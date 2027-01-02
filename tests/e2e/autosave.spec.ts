// Autosave, recovery and deleting stored data. Runs on the development server
// and on both production builds.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { translate } from '../../src/i18n'
import type { LanguageCode } from '../../src/i18n/types'
import { MAX_AGE_DAYS, MAX_COPIES } from '../../src/app/state/autosave/limits'

const t = (language: LanguageCode, key: string, values = {}) =>
  translate(language, key, values)
const button = (page: Page, key: string, language: LanguageCode = 'en') =>
  page.getByRole('button', { name: t(language, key), exact: true })
const step = (page: Page, id: string, language: LanguageCode = 'en') =>
  page
    .locator('.stepper')
    .getByRole('button', { name: t(language, `workflow.${id}`) })
    .click()
const dialog = (page: Page) => page.getByRole('dialog')
const surveyName = (page: Page, language: LanguageCode = 'en') =>
  page.getByLabel(t(language, 'project.surveyName'))
const status = (page: Page) => page.locator('.autosave-status')

const CSV = 'variable_name,variable_label\nplot_area,Plot area'

/** Waits until what is on screen is in storage. */
async function kept(page: Page) {
  await expect(status(page)).toHaveAttribute('data-state', 'kept')
}

function stored(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const open = indexedDB.open('data-cleaning-syntax-app')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const database = open.result

          if (!database.objectStoreNames.contains('autosaves')) {
            database.close()
            resolve([])
            return
          }

          const all = database
            .transaction('autosaves')
            .objectStore('autosaves')
            .getAll()
          all.onsuccess = () => {
            database.close()
            resolve(all.result)
          }
        }
      }),
  )
}

async function putStored(page: Page, records: unknown[]) {
  await page.evaluate(
    (records) =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open('data-cleaning-syntax-app')
        open.onsuccess = () => {
          const write = open.result.transaction('autosaves', 'readwrite')
          records.forEach((record) =>
            write.objectStore('autosaves').put(record),
          )
          write.oncomplete = () => {
            open.result.close()
            resolve()
          }
        }
      }),
    records,
  )
}

/** The plan and the four scripts, without the line that says when. */
async function outputs(page: Page, language: LanguageCode) {
  await step(page, 'export', language)
  const buttons = page.getByRole('button', {
    name: new RegExp(`^${t(language, 'common.download')} `),
  })
  await expect(buttons).toHaveCount(7)
  const files: Record<string, string> = {}

  for (const item of await buttons.all()) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      item.click(),
    ])

    if (!file.suggestedFilename().endsWith('.md')) {
      files[file.suggestedFilename()] = readFileSync(
        await file.path(),
        'utf8',
      ).replace(/^.*(Generation timestamp|Horodatage de génération).*$/gm, '')
    }
  }

  return files
}

for (const offline of [false, true]) {
  const language = offline ? 'fr' : 'en'

  test(`a refresh during review offers to restore (${offline ? 'offline, French' : 'English'})`, async ({
    page,
    context,
  }) => {
    await page.goto('./')
    const production = await page.evaluate(
      () => !document.querySelector('script[src*="@vite"]'),
    )
    await page.locator('.ui-language-selector select').selectOption(language)
    await surveyName(page, language).fill('Refreshed survey')
    await step(page, 'metadata', language)
    await button(page, 'metadata.loadDemo', language).click()
    await step(page, 'metadata', language)
    await page.getByLabel(t(language, 'manual.variableName')).fill('visits')
    await page
      .getByLabel(t(language, 'manual.variableType'))
      .selectOption('count')
    await page.getByLabel(t(language, 'manual.validMinimum')).fill('0')
    await button(page, 'manual.addVariable', language).click()
    await page.getByLabel(t(language, 'metadata.pasteCsv')).fill(CSV)
    await page.getByLabel(t(language, 'manual.variableName')).fill('half')
    await step(page, 'rules', language)
    await page
      .locator('.rule-group input[type="checkbox"]:enabled:checked')
      .first()
      .click()
    const before = await outputs(page, language)
    const revision = await page.locator('.project-revision').innerText()
    await step(page, 'rules', language)
    await kept(page)

    // Only a built app can be loaded again with no network.
    if (offline && production) {
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready
      })
      await context.setOffline(true)
    }

    await page.reload()
    await expect(dialog(page)).toContainText('Refreshed survey')
    await expect(dialog(page)).toContainText(t(language, 'projectFile.unsaved'))
    // Nothing is restored before the analyst says so.
    await expect(surveyName(page, language)).not.toHaveValue('Refreshed survey')
    await button(page, 'recovery.restore', language).click()
    await expect(
      page.getByRole('heading', { name: t(language, 'rules.title') }),
    ).toBeFocused()
    await expect(page.locator('.project-revision')).toHaveText(revision)
    await expect(page.locator('.project-bar')).toContainText(
      t(language, 'projectFile.unsaved'),
    )
    await step(page, 'metadata', language)
    await expect(page.getByLabel(t(language, 'metadata.pasteCsv'))).toHaveValue(
      CSV,
    )
    await expect(
      page.getByLabel(t(language, 'manual.variableName')),
    ).toHaveValue('half')
    expect(await outputs(page, language)).toEqual(before)
    // The restored copy has replaced the one it came from.
    await kept(page)
    await expect.poll(async () => (await stored(page)).length).toBe(1)
  })
}

test('start afresh deletes nothing, and a copy is deleted only when confirmed', async ({
  page,
}) => {
  await page.goto('./')
  await surveyName(page).fill('First')
  await kept(page)
  await page.reload()
  await button(page, 'recovery.afresh').click()
  await surveyName(page).fill('Second')
  await kept(page)
  expect(await stored(page)).toHaveLength(2)
  await page.reload()
  await expect(dialog(page)).toContainText('First')
  await expect(dialog(page)).toContainText('Second')
  const first = page.locator('.recovery-copy', { hasText: 'First' })
  await first.getByRole('button', { name: t('en', 'recovery.delete') }).click()
  expect(await stored(page)).toHaveLength(2)
  await first
    .getByRole('button', { name: t('en', 'recovery.confirmDelete') })
    .click()
  await expect(dialog(page)).not.toContainText('First')
  await expect.poll(async () => (await stored(page)).length).toBe(1)
})

test('damaged, tampered and newer stored data is reported and does no harm', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./')
  await surveyName(page).fill('Good')
  await kept(page)
  const [good] = await stored(page)
  const file = JSON.parse(good.file as string)
  await putStored(page, [
    { ...good, key: 'damaged', file: '{"format":' },
    {
      ...good,
      key: 'tampered',
      file: JSON.stringify({ ...file, nextVariableNumber: 0 }),
    },
    {
      ...good,
      key: 'newer',
      file: JSON.stringify({ ...file, schemaVersion: 3 }),
    },
    { key: 'junk', nonsense: true },
  ])
  await page.reload()
  await expect(dialog(page)).toContainText(t('en', 'project.refusal.not_json'))
  await expect(dialog(page)).toContainText(
    t('en', 'project.refusal.newer_version', { saved: 3, known: 2 }),
  )
  await expect(page.locator('.recovery-copy[data-damaged]')).toHaveCount(4)
  const damaged = page.locator('.recovery-copy[data-damaged]').first()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    damaged.getByRole('button', { name: t('en', 'recovery.download') }).click(),
  ])
  expect(readFileSync(await download.path(), 'utf8')).not.toBe('')
  await damaged
    .getByRole('button', { name: t('en', 'recovery.delete') })
    .click()
  await damaged
    .getByRole('button', { name: t('en', 'recovery.confirmDelete') })
    .click()
  await expect.poll(async () => (await stored(page)).length).toBe(4)
  await button(page, 'recovery.restore').click()
  await expect(surveyName(page)).toHaveValue('Good')
  expect(errors).toEqual([])
})

for (const failure of ['blocked', 'full'] as const) {
  test(`the app works when storage is ${failure}, and says so`, async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript((failure) => {
      if (failure === 'full') {
        IDBObjectStore.prototype.put = () => {
          throw new DOMException('full', 'QuotaExceededError')
        }
        return
      }

      const refuse = () => {
        throw new DOMException('blocked', 'SecurityError')
      }
      IDBFactory.prototype.open = refuse
      Object.defineProperty(window, 'localStorage', { get: refuse })
    }, failure)
    await page.goto('./')
    await surveyName(page).fill('Still works')
    await expect(status(page)).toContainText(t('en', `autosave.${failure}`))
    await expect(dialog(page)).toHaveCount(0)
    await step(page, 'metadata')
    await button(page, 'metadata.loadDemo').click()
    await expect(
      page.getByRole('heading', { name: t('en', 'variables.title') }),
    ).toBeVisible()
    // Nothing holds this work, so leaving asks.
    expect(await leavingAsks(page)).toBe(true)
    expect(errors).toEqual([])
  })
}

const leavingAsks = (page: Page) =>
  page.evaluate(() => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
  })

test('leaving asks only when neither a file nor autosave holds the work', async ({
  page,
}) => {
  await page.goto('./')
  expect(await leavingAsks(page)).toBe(false)
  await surveyName(page).fill('Held')
  await kept(page)
  expect(await leavingAsks(page)).toBe(false)
  await button(page, 'autosave.turnOff').click()
  await surveyName(page).fill('Not held')
  await expect(status(page)).toContainText(t('en', 'autosave.off'))
  expect(await leavingAsks(page)).toBe(true)
  await Promise.all([
    page.waitForEvent('download'),
    button(page, 'projectFile.save').click(),
  ])
  await expect.poll(() => leavingAsks(page)).toBe(false)
  // The choice lasts.
  await page.reload()
  await button(page, 'recovery.afresh').click()
  await expect(status(page)).toContainText(t('en', 'autosave.off'))
})

test('deleting stored data empties storage in every tab, and it stays empty', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await surveyName(page).fill('Mine')
  await kept(page)
  const other = await context.newPage()
  await other.goto('./')
  await surveyName(other).fill('Theirs')
  await kept(other)
  expect(await stored(page)).toHaveLength(2)

  await button(page, 'stored.delete').click()
  await expect(dialog(page)).toContainText(t('en', 'stored.what'))
  await expect(dialog(page)).toContainText(t('en', 'stored.stays'))
  await button(page, 'replace.cancel').click()
  expect(await stored(page)).toHaveLength(2)
  await button(page, 'stored.delete').click()
  await button(page, 'stored.confirm').click()
  await expect.poll(async () => (await stored(page)).length).toBe(0)
  await expect(status(page)).toContainText(t('en', 'autosave.deleted'))
  await expect(status(other)).toContainText(t('en', 'autosave.deleted'))

  await surveyName(page).fill('Mine, edited')
  await surveyName(other).fill('Theirs, edited')
  await page.waitForTimeout(1500)
  expect(await stored(page)).toEqual([])
  await other.close()
  await page.reload()
  await expect(surveyName(page)).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
  expect(await stored(page)).toEqual([])
})

test('two tabs keep their own copies', async ({ page, context }) => {
  await page.goto('./')
  await surveyName(page).fill('Tab one')
  await kept(page)
  const other = await context.newPage()
  await other.goto('./')
  // The first tab is open: its work is not offered here.
  await expect(surveyName(other)).toBeVisible()
  await other.waitForTimeout(500)
  await expect(dialog(other)).toHaveCount(0)
  await surveyName(other).fill('Tab two')
  await kept(other)
  await surveyName(page).fill('Tab one again')
  await kept(page)
  const names = async () =>
    (await stored(page)).map((record) => record.surveyName).sort()
  await expect.poll(names).toEqual(['Tab one again', 'Tab two'])
  await other.close()
  await page.reload()
  await expect(dialog(page)).toContainText('Tab one again')
  await expect(dialog(page)).toContainText('Tab two')
})

for (const language of ['en', 'fr'] as LanguageCode[]) {
  test(`pasted text that is not a dictionary is said not to be kept (${language})`, async ({
    page,
  }) => {
    await page.goto('./')
    await page.locator('.ui-language-selector select').selectOption(language)
    await step(page, 'metadata', language)
    await page
      .getByLabel(t(language, 'metadata.pasteCsv'))
      .fill('12,34,56\n1,2,3')
    const note = t(language, 'autosave.textNotKept')

    // Nothing else to keep: the status settles all the same.
    await expect(status(page)).toContainText(note)
    await expect(status(page)).toHaveAttribute('data-state', 'idle')
    expect(await leavingAsks(page)).toBe(true)
    expect(await stored(page)).toEqual([])

    // With something else, that is kept, and when.
    await step(page, 'project', language)
    await surveyName(page, language).fill('Kept apart')
    await kept(page)
    await expect(status(page)).toContainText(note)
    await expect(status(page)).toContainText(/\d{1,2}:\d{2}/)
    expect(await leavingAsks(page)).toBe(true)
    expect((await stored(page)).map((record) => record.csvText)).toEqual([''])
  })
}

for (const locks of [true, false]) {
  test(`old copies are removed within the stated limits, and this is said (${locks ? 'with' : 'without'} tab locks)`, async ({
    page,
  }) => {
    if (!locks) {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'locks', { value: undefined })
      })
    }
    const limits = t('en', locks ? 'stored.limits' : 'stored.limitsAge', {
      copies: MAX_COPIES,
      days: MAX_AGE_DAYS,
    })

    await page.goto('./')
    await expect(page.locator('.autosave-bar')).toContainText(limits)
    await surveyName(page).fill('Newest')
    await kept(page)
    const [record] = await stored(page)
    const aged = (key: string, days: number) => ({
      ...record,
      key,
      updatedAt: new Date(Date.now() - days * 86_400_000).toISOString(),
    })
    await putStored(page, [
      ...[1, 2, 3, 4, 5].map((days) => aged(`d${days}`, days)),
      aged('expired', MAX_AGE_DAYS + 1),
    ])
    await page.reload()

    const removed = locks
      ? t('en', 'stored.removed.many', { count: 2 })
      : t('en', 'stored.removed.one', { count: 1 })
    await expect(dialog(page)).toContainText(limits)
    await expect(dialog(page)).toContainText(removed)
    await expect(page.locator('.autosave-bar')).toContainText(removed)
    await expect
      .poll(async () => (await stored(page)).length)
      .toBe(locks ? 5 : 6)
  })
}
