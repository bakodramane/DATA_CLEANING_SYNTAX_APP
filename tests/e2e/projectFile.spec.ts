// Saving and opening a project on screen. Runs on the development server and on
// both production builds.
import { readFileSync, writeFileSync } from 'node:fs'
import {
  expect,
  test,
  type Browser,
  type Page,
  type TestInfo,
} from '@playwright/test'
import { translate } from '../../src/i18n'
import type { LanguageCode } from '../../src/i18n/types'

const dialog = (page: Page) => page.getByRole('dialog')
const t = (language: LanguageCode, key: string, values = {}) =>
  translate(language, key, values)

const button = (page: Page, key: string, language: LanguageCode = 'en') =>
  page.getByRole('button', { name: t(language, key), exact: true })
const step = (page: Page, id: string, language: LanguageCode = 'en') =>
  page
    .locator('.stepper')
    .getByRole('button', { name: t(language, `workflow.${id}`) })
    .click()
const heading = (page: Page, key: string, language: LanguageCode = 'en') =>
  page.getByRole('heading', { name: t(language, key), exact: true })

async function download(page: Page, name: string | RegExp) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name, exact: true }).click(),
  ])

  return {
    name: file.suggestedFilename(),
    text: readFileSync(await file.path(), 'utf8'),
  }
}

const save = (page: Page, language: LanguageCode = 'en') =>
  download(page, t(language, 'projectFile.save'))

async function open(
  page: Page,
  info: TestInfo,
  text: string,
  name = 'opened.json',
  language: LanguageCode = 'en',
) {
  const path = info.outputPath(name)
  writeFileSync(path, text)
  const chooser = page.waitForEvent('filechooser')
  await button(page, 'projectFile.open', language).press('Enter')
  await (await chooser).setFiles(path)
}

/** The plan and the four scripts, without the line that says when. */
async function outputs(page: Page, language: LanguageCode) {
  await step(page, 'export', language)
  const buttons = page.getByRole('button', {
    name: new RegExp(`^${t(language, 'common.download')} `),
  })
  await expect(buttons).toHaveCount(6)
  const files: Record<string, string> = {}

  for (const item of await buttons.all()) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      item.click(),
    ])
    const filename = file.suggestedFilename()

    if (!filename.endsWith('.md')) {
      files[filename] = readFileSync(await file.path(), 'utf8').replace(
        /^.*(Generation timestamp|Horodatage de génération).*$/gm,
        '',
      )
    }
  }

  return files
}

async function freshPage(browser: Browser, info: TestInfo) {
  const context = await browser.newContext({
    baseURL: info.project.use.baseURL,
  })
  const page = await context.newPage()
  await page.goto('./')
  await context.setOffline(true)

  return { context, page }
}

async function buildWork(page: Page) {
  await page.goto('./')
  await page.getByLabel('Survey or project name').fill('Saved survey')
  await page.getByLabel(t('en', 'app.languageSelector')).selectOption('fr')
  await step(page, 'metadata', 'fr')
  await button(page, 'metadata.loadDemo', 'fr').click()
  await expect(heading(page, 'variables.title', 'fr')).toBeVisible()
  await step(page, 'metadata', 'fr')
  await page.getByLabel(t('fr', 'manual.variableName')).fill('visits')
  await page.getByLabel(t('fr', 'manual.variableType')).selectOption('count')
  await page.getByLabel(t('fr', 'manual.validMinimum')).fill('0')
  await button(page, 'manual.addVariable', 'fr').click()
  await step(page, 'rules', 'fr')
  await page
    .locator('.rule-group input[type="checkbox"]:enabled:checked')
    .first()
    .click()
}

test('a saved project reopens elsewhere and gives the same outputs', async ({
  page,
  browser,
}, info) => {
  await buildWork(page)
  await expect(page.locator('.project-bar')).toContainText(
    t('fr', 'projectFile.unsaved'),
  )
  const file = await save(page, 'fr')
  expect(file.name).toBe('saved-survey.cleaning-project.json')
  await expect(page.locator('.project-bar')).toContainText(
    t('fr', 'projectFile.prepared', { filename: file.name }),
  )
  await expect(page.locator('.project-bar')).not.toContainText(
    t('fr', 'projectFile.unsaved'),
  )
  const before = await outputs(page, 'fr')
  // The export step lists the project file apart from the outputs.
  await expect(button(page, 'projectFile.saveFile', 'fr')).toBeVisible()

  const other = await freshPage(browser, info)
  await open(other.page, info, file.text, file.name)
  await expect(heading(other.page, 'variables.title', 'fr')).toBeFocused()
  await expect(dialog(other.page)).toHaveCount(0)
  await expect(other.page.locator('.project-bar')).not.toContainText(
    t('fr', 'projectFile.unsaved'),
  )
  expect(await outputs(other.page, 'fr')).toEqual(before)
  await other.page.locator('.review-history summary').click()
  await expect(other.page.locator('.review-history')).toContainText('visits')

  await step(other.page, 'project', 'fr')
  await expect(
    other.page.getByLabel(t('fr', 'project.surveyName')),
  ).toHaveValue('Saved survey')
  // The same file again: nothing is at risk, so nothing is asked.
  await open(other.page, info, file.text, file.name, 'fr')
  await expect(heading(other.page, 'variables.title', 'fr')).toBeFocused()
  await expect(dialog(other.page)).toHaveCount(0)
  await other.context.close()
})

test('a refused file leaves the work as it was', async ({ page }, info) => {
  await buildWork(page)
  const file = await save(page, 'fr')
  await page.locator('.ui-language-selector select').selectOption('en')
  const revision = await page.locator('.project-revision').innerText()
  const project = JSON.parse(file.text)
  const bad: [string, string, string][] = [
    ['invalid', '{"format": ', t('en', 'project.refusal.not_json')],
    [
      'tampered',
      JSON.stringify({ ...project, nextVariableNumber: 1 }),
      t('en', 'project.refusal.inconsistent_ids'),
    ],
    [
      'newer',
      JSON.stringify({ ...project, schemaVersion: 3 }),
      t('en', 'project.refusal.newer_version', { saved: 3, known: 2 }),
    ],
  ]

  for (const [name, text, reason] of bad) {
    await open(page, info, text, `${name}.json`)
    await expect(page.getByRole('alert')).toContainText(reason)
    await expect(dialog(page)).toHaveCount(0)
    await expect(heading(page, 'rules.title')).toBeVisible()
    await expect(page.locator('.project-revision')).toHaveText(revision)
  }

  await button(page, 'projectFile.dismissRefusal').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('a plan from v0.9.0 opens with the list of what it does not hold', async ({
  page,
}, info) => {
  await page.goto('./')
  await open(
    page,
    info,
    readFileSync('tests/fixtures/cleaning-plan-v0.9.0.json', 'utf8'),
  )
  await expect(heading(page, 'variables.title')).toBeFocused()
  const notices = page.locator('.open-notices')

  for (const group of ['notRestored', 'versions', 'check']) {
    await expect(
      notices.getByRole('heading', {
        name: t('en', `projectFile.group.${group}`),
      }),
    ).toBeVisible()
  }

  await step(page, 'export')
  await expect(notices).toBeVisible()
  await button(page, 'projectFile.dismissNotices').click()
  await expect(notices).toHaveCount(0)
  // Not saved as a project yet.
  await expect(page.locator('.project-bar')).toContainText(
    t('en', 'projectFile.unsaved'),
  )
})

test('unsaved work is replaced only after asking', async ({ page }, info) => {
  await page.goto('./')
  await page.getByLabel('Survey or project name').fill('Other survey')
  const other = await save(page)
  // Just saved: no question.
  await button(page, 'projectFile.new').click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.getByLabel('Survey or project name')).not.toHaveValue(
    'Other survey',
  )
  await page.getByLabel('Survey or project name').fill('Mine')

  // Cancel, by button and by Escape.
  await open(page, info, other.text)
  await expect(dialog(page)).toContainText(t('en', 'projectFile.replaceHelp'))
  await expect(button(page, 'replace.cancel')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Survey or project name')).toHaveValue('Mine')
  await button(page, 'projectFile.new').click()
  await button(page, 'replace.cancel').click()
  await expect(page.getByLabel('Survey or project name')).toHaveValue('Mine')

  // Save first: the file is prepared, and replacing is still a separate act.
  await open(page, info, other.text)
  const mine = await download(page, t('en', 'projectFile.saveFirst'))
  expect(JSON.parse(mine.text).project.surveyName).toBe('Mine')
  await expect(dialog(page)).toContainText(
    t('en', 'projectFile.prepared', { filename: mine.name }),
  )
  await button(page, 'projectFile.replaceSaved').click()
  await expect(page.getByLabel('Survey or project name')).toHaveValue(
    'Other survey',
  )

  // Replace without saving.
  await page.getByLabel('Survey or project name').fill('Lost')
  await open(page, info, mine.text)
  await button(page, 'projectFile.replaceConfirm').click()
  await expect(page.getByLabel('Survey or project name')).toHaveValue('Mine')
})

test('an edit made while a file is read is not lost', async ({
  page,
}, info) => {
  await page.goto('./')
  const file = await save(page)
  // The read is held until the test has typed.
  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer
    Blob.prototype.arrayBuffer = async function () {
      await new Promise((resolve) => setTimeout(resolve, 1500))
      return read.call(this)
    }
  })
  await open(page, info, file.text)
  await expect(page.locator('.project-bar')).toContainText(
    t('en', 'projectFile.reading'),
  )
  await page.getByLabel('Survey or project name').fill('Typed meanwhile')
  await expect(dialog(page)).toBeVisible()
})
