// A confirmed deletion of stored data is not lost by leaving the page at once.
// Runs on the development server and on both production builds.
import { expect, test, type Page } from '@playwright/test'
import { translate } from '../../src/i18n'

const t = (key: string, values = {}) => translate('en', key, values)
const button = (page: Page, key: string) =>
  page.getByRole('button', { name: t(key), exact: true })
const dialog = (page: Page) => page.getByRole('dialog')
const surveyName = (page: Page) => page.getByLabel(t('project.surveyName'))
const status = (page: Page) => page.locator('.autosave-status')
const kept = (page: Page) =>
  expect(status(page)).toHaveAttribute('data-state', 'kept')

/** The survey names of the copies in storage. */
function stored(page: Page) {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const open = indexedDB.open('data-cleaning-syntax-app')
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
            resolve(all.result.map((record) => record.surveyName).sort())
          }
        }
      }),
  )
}

async function work(page: Page, name: string) {
  await surveyName(page).fill(name)
  await kept(page)
}

/** Confirms a deletion and reloads without waiting for anything. */
async function confirmAndLeave(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
  await page.reload()
}

/** A built app reloads from its cache, faster than a deletion ends. */
async function ready(page: Page) {
  await page.goto('./')
  await page.evaluate(async () => {
    if (!document.querySelector('script[src*="@vite"]')) {
      await navigator.serviceWorker.ready
    }
  })
  await page.reload()
}

test('deleting all stored data survives an immediate reload', async ({
  page,
}) => {
  await ready(page)

  for (let round = 1; round <= 8; round += 1) {
    await work(page, `Round ${round}`)
    await button(page, 'stored.delete').click()
    await confirmAndLeave(page, t('stored.confirm'))
    await expect(surveyName(page)).toBeVisible()
    await expect.poll(() => stored(page), `round ${round}`).toEqual([])
    await expect(dialog(page)).toHaveCount(0)
  }
})

test('deleting one copy survives an immediate reload', async ({ page }) => {
  await ready(page)
  await work(page, 'Stays')

  for (let round = 1; round <= 5; round += 1) {
    await page.reload()
    await button(page, 'recovery.afresh').click()
    await work(page, 'Goes')
    await page.reload()
    const copy = page.locator('.recovery-copy', { hasText: 'Goes' })
    await copy.getByRole('button', { name: t('recovery.delete') }).click()
    await confirmAndLeave(page, t('recovery.confirmDelete'))
    await expect(dialog(page)).toContainText('Stays')
    await expect(dialog(page)).not.toContainText('Goes')
    await expect.poll(() => stored(page), `round ${round}`).toEqual(['Stays'])
    await button(page, 'recovery.afresh').click()
  }
})

const failDeletion = (page: Page) =>
  page.evaluate(() => {
    const refuse = () => {
      throw new DOMException('refused', 'UnknownError')
    }
    IDBObjectStore.prototype.clear = refuse
    IDBObjectStore.prototype.delete = refuse
  })

test('a deletion that fails is said to have failed, and is done later', async ({
  page,
}) => {
  await page.goto('./')
  await work(page, 'Mine')
  await failDeletion(page)
  await button(page, 'stored.delete').click()
  await button(page, 'stored.confirm').click()
  await expect(status(page)).toHaveAttribute('data-state', 'delete_failed')
  await expect(status(page)).toContainText(t('autosave.delete_failed'))
  expect(await stored(page)).toEqual(['Mine'])
  // Nothing is stored while the deletion is outstanding.
  await surveyName(page).fill('Mine, edited')
  await page.waitForTimeout(1500)
  expect(await stored(page)).toEqual(['Mine'])
  await expect(status(page)).toHaveAttribute('data-state', 'delete_failed')
  await page.reload()
  await expect(surveyName(page)).toBeVisible()
  await expect.poll(() => stored(page)).toEqual([])
  await expect(dialog(page)).toHaveCount(0)
})

test('another open tab completes a deletion that this one could not', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await work(page, 'Mine')
  const other = await context.newPage()
  await other.goto('./')
  await work(other, 'Theirs')
  await failDeletion(page)
  await button(page, 'stored.delete').click()
  await button(page, 'stored.confirm').click()
  await expect.poll(() => stored(other)).toEqual([])
  await expect(status(other)).toHaveAttribute('data-state', 'deleted')
  await surveyName(other).fill('Theirs, edited')
  await other.waitForTimeout(1500)
  expect(await stored(other)).toEqual([])
  await other.close()
})

test('without a place to record it, leaving asks until the deletion is done', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('blocked', 'SecurityError')
      },
    })
  })
  await page.goto('./')
  await work(page, 'Mine')
  // Observed in the same task as the click, before the deletion can end.
  const asks = await (async () => {
    await button(page, 'stored.delete').click()
    return page
      .getByRole('button', { name: t('stored.confirm'), exact: true })
      .evaluate(
        (element) =>
          new Promise<boolean>((resolve) => {
            ;(element as HTMLButtonElement).click()
            queueMicrotask(() => {
              const event = new Event('beforeunload', { cancelable: true })
              window.dispatchEvent(event)
              resolve(event.defaultPrevented)
            })
          }),
      )
  })()
  expect(asks).toBe(true)
  await expect(status(page)).toHaveAttribute('data-state', 'deleted')
  expect(await stored(page)).toEqual([])
})
