// Importing results on screen, in both languages. Runs on the development
// server and on both production builds. R does not run here: the file is made
// from the identity and the checks that the downloaded script holds.
import { readFileSync, writeFileSync } from 'node:fs'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { translate } from '../../src/i18n'
import type { LanguageCode } from '../../src/i18n/types'

const CSV = [
  'variable_name,variable_label,data_type,role,missing_codes,valid_min',
  'plot,Plot,identifier,identifier,,',
  'area_planted,Area planted,continuous,analysis,999,0',
  'area_harvested,Area harvested,continuous,analysis,999,0',
  'yield_kg,Yield,continuous,analysis,999,0',
].join('\n')

// Counts by position: flagged, nothing flagged, skipped, failed.
const OUTCOMES = [
  { status: 'completed', counts: [80, 4, 15, 5] },
  { status: 'completed', counts: [100, 0, 0, 0] },
  { status: 'skipped', reason: 'no_eligible_record' },
  { status: 'failed', reason: 'variable_not_in_data' },
]

function resultsFrom(script: string, rows = 100) {
  const literal = /\.results_json <- paste0\(\s*("(?:\\.|[^"\\])*")/
  const head = JSON.parse(script.match(literal)![1]) as string
  const checks = [
    ...script.matchAll(
      /^\.results_(?:check\(\s*|add\()("(?:\\.|[^"\\])*")(?:, "unavailable", "(\w+)")?/gm,
    ),
  ].map(([, fragment, unavailable], index) => {
    const entry = JSON.parse(`${JSON.parse(fragment)}}`)

    if (unavailable) {
      return { ...entry, status: 'unavailable', reason: unavailable }
    }

    const { status, reason, counts } = OUTCOMES[index % OUTCOMES.length]
    const [eligible, flagged, notApplicable, missingInformation] = counts ?? []

    return counts
      ? {
          ...entry,
          status,
          eligible,
          flagged,
          notApplicable,
          missingInformation,
        }
      : { ...entry, status, reason }
  })

  return {
    ...JSON.parse(`${head.replace(/,\s*$/, '')}}`),
    runId: '20270102T101500Z-7f3a',
    runAt: '2027-01-02T10:15:00Z',
    versions: { app: 'test', r: '4.3.3', dplyr: '1.1.4' },
    dataset: {
      rows,
      columns: 4,
      variableNamesHash: `md5:${'0'.repeat(32)}`,
    },
    weighted: false,
    checks,
  }
}

function tools(page: Page, info: TestInfo, language: LanguageCode) {
  const t = (key: string, values = {}) => translate(language, key, values)
  const button = (key: string) =>
    page.getByRole('button', { name: t(key), exact: true })
  const step = (id: string) =>
    page
      .locator('.stepper')
      .getByRole('button', { name: t(`workflow.${id}`) })
      .click()
  let files = 0

  async function choose(key: string, text: string) {
    const path = info.outputPath(`file-${(files += 1)}.json`)
    writeFileSync(path, text)
    const chooser = page.waitForEvent('filechooser')
    // From the keyboard.
    await button(key).press('Enter')
    await (await chooser).setFiles(path)
  }

  async function download(name: string) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name, exact: true }).click(),
    ])

    return readFileSync(await file.path(), 'utf8')
  }

  async function script() {
    await step('syntax')
    await page.getByRole('tab', { name: t('resultsScript.title') }).click()
    const name = `${t('common.download')} ${t('resultsScript.title')}`
    const text = await download(name)
    await step('export')

    return text
  }

  return { t, button, step, choose, download, script }
}

for (const language of ['en', 'fr'] as LanguageCode[]) {
  test(`results are imported, refused, kept and out of date (${language})`, async ({
    page,
    context,
    baseURL,
  }, info) => {
    const { t, button, step, choose, download, script } = tools(
      page,
      info,
      language,
    )
    const foreign: string[] = []
    const problems: string[] = []
    context.on('request', (request) => {
      if (!request.url().startsWith(new URL(baseURL!).origin)) {
        foreign.push(request.url())
      }
    })
    page.on('console', (message) => {
      if (/content security policy/i.test(message.text())) {
        problems.push(message.text())
      }
    })
    page.on('pageerror', (error) => problems.push(error.message))
    const section = page.locator('.results-section')
    const rows = section.locator('.results-table tbody tr')
    const revision = page.locator('.project-revision')

    await page.goto('./')
    const production = await page.evaluate(
      () => !document.querySelector('script[src*="@vite"]'),
    )
    await page.locator('.ui-language-selector select').selectOption(language)
    await step('metadata')
    await page.getByLabel(t('metadata.pasteCsv')).fill(CSV)
    await button('metadata.importPastedCsv').click()
    const text = await script()
    const file = resultsFrom(text)
    const before = await revision.innerText()

    // Only a built app can work with no network.
    if (production) {
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready
      })
      await context.setOffline(true)
    }

    await download(t('projectFile.save'))
    await expect(page.locator('.project-bar')).not.toContainText(
      t('projectFile.unsaved'),
    )
    await choose('results.import', JSON.stringify(file))
    await expect(section).toContainText(t('results.imported'))
    await expect(section).toContainText(t('results.unweighted'))
    await expect(section).toContainText(t('results.confidential'))
    await expect(rows).toHaveCount(file.checks.length)
    // Each kind of outcome is told apart in words.
    for (const state of ['flagged', 'zero', 'skipped', 'failed']) {
      await expect(
        section.locator(`tr[data-result="${state}"]`).first(),
      ).toContainText(t(`results.status.${state}`))
    }
    await expect(
      section.locator('tr[data-result="skipped"]').first(),
    ).toContainText(t('results.none'))
    // No new revision, but work that is not saved.
    await expect(revision).toHaveText(before)
    await expect(page.locator('.project-bar')).toContainText(
      t('projectFile.unsaved'),
    )
    await page.screenshot({
      path: info.outputPath(`results-${language}.png`),
      fullPage: true,
    })

    // Another project's file is refused and changes nothing.
    await choose(
      'results.import',
      JSON.stringify({
        ...file,
        projectId: '0b7a4f52-2f55-4b3e-8a0a-1a2b3c4d5e6f',
      }),
    )
    await expect(section.getByRole('alert')).toContainText(
      t('project.refusal.results_other_project'),
    )
    await expect(rows).toHaveCount(file.checks.length)

    // A second file replaces the first only when agreed.
    const second = {
      ...resultsFrom(text, 101),
      runId: '20270103T101500Z-0001',
      checks: file.checks.map((entry: { status: string }) =>
        entry.status === 'completed'
          ? {
              ...entry,
              eligible: 101,
              flagged: 0,
              notApplicable: 0,
              missingInformation: 0,
            }
          : entry,
      ),
    }
    await choose('results.import', JSON.stringify(second))
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText(t('results.replace.rowsDiffer'))
    await page.screenshot({
      path: info.outputPath(`results-replace-${language}.png`),
    })
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(section).toContainText('100')
    await expect(section.locator('tr[data-result="flagged"]')).not.toHaveCount(
      0,
    )

    // Out of date after a change of checks, and usable again once undone.
    await step('project')
    const surveyName = page.getByLabel(t('project.surveyName'))
    const named = await surveyName.inputValue()
    await surveyName.fill('Renamed')
    await step('export')
    await expect(section).toContainText(t('results.outOfDate'))
    await expect(section).toContainText(
      t('project.refusal.results_other_revision', {
        saved: file.planRevision,
        current: Number((await revision.innerText()).match(/\d+/)![0]),
      }),
    )
    await page.screenshot({
      path: info.outputPath(`results-stale-${language}.png`),
      fullPage: true,
    })
    await step('project')
    await surveyName.fill(named)
    await step('export')
    await expect(section).not.toContainText(t('results.outOfDate'))

    // A change of language alone is no change of checks.
    const other = language === 'en' ? 'fr' : 'en'
    await page.locator('.ui-language-selector select').selectOption(other)
    await expect(section).toContainText(
      translate(other, 'results.otherLanguage', {
        language: translate(other, `results.language.${language}`),
      }),
    )
    await page.locator('.ui-language-selector select').selectOption(language)

    // Kept by autosave, and offered back after a reload.
    await expect(page.locator('.autosave-status')).toHaveAttribute(
      'data-state',
      'kept',
    )
    await page.reload()
    await button('recovery.restore').click()
    await step('export')
    await expect(rows).toHaveCount(file.checks.length)

    // Kept in the project file, and opened again where nothing is stored.
    const saved = await download(t('projectFile.save'))
    expect(JSON.parse(saved).results).toEqual(file)
    await button('stored.delete').click()
    await button('stored.confirm').click()
    await expect(page.locator('.autosave-status')).toHaveAttribute(
      'data-state',
      'deleted',
    )
    await page.reload()
    await page.locator('.ui-language-selector select').selectOption(language)
    await choose('projectFile.open', saved)
    await expect(
      page.getByRole('heading', { name: t('variables.title') }),
    ).toBeVisible()
    await step('export')
    await expect(rows).toHaveCount(file.checks.length)
    await expect(section).not.toContainText(t('results.outOfDate'))

    // A file whose results do not fit its plan opens, and says why.
    const unfit = JSON.parse(saved)
    unfit.results.checks.pop()
    await button('projectFile.new').click()
    await choose('projectFile.open', JSON.stringify(unfit))
    await expect(page.locator('body')).toContainText(
      t('project.notice.results_not_current', { reason: '' }).trim(),
    )
    await step('export')
    await expect(section).toContainText(t('results.outOfDate'))
    await expect(rows).toHaveCount(file.checks.length - 1)

    expect(foreign).toEqual([])
    expect(problems).toEqual([])
  })
}
