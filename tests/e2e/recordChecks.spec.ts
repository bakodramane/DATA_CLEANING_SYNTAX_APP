// The record key and the comparison rules on screen, in both languages. Runs on
// the development server and on both production builds.
import { readFileSync, writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { translate } from '../../src/i18n'
import type { LanguageCode } from '../../src/i18n/types'

const CSV = [
  'variable_name,variable_label,data_type,role,missing_codes',
  'household_id,Household,identifier,identifier,',
  'person_id,Person,identifier,identifier,',
  'planted_area_ha,Planted,continuous,analysis,999',
  'harvested_area_ha,Harvested,continuous,analysis,999',
].join('\n')

async function scripts(page: Page, step: (id: string) => Promise<void>) {
  await step('syntax')
  const result: Record<string, string> = {}

  for (const target of ['SPSS v18', 'Stata v14', 'R', 'Python']) {
    await page.getByRole('tab', { name: target, exact: true }).click()
    result[target] = await page.locator('.code-preview pre').innerText()
  }

  return result
}

for (const language of ['en', 'fr'] as LanguageCode[]) {
  test(`record key and comparison rules (${language})`, async ({
    page,
  }, info) => {
    const t = (key: string, values = {}) => translate(language, key, values)
    const button = (key: string, values = {}) =>
      page.getByRole('button', { name: t(key, values), exact: true })
    const step = (id: string) =>
      page
        .locator('.stepper')
        .getByRole('button', { name: t(`workflow.${id}`) })
        .click()
    const section = page.locator('.record-key')
    const state = section.locator('[data-duplicate-check]')
    const rules = page.locator('.comparison-rules')
    const condition = rules.getByLabel(t('ruleForm.condition'))

    await page.goto('./')
    await page.locator('.ui-language-selector select').selectOption(language)
    await step('metadata')
    await page.getByLabel(t('metadata.pasteCsv')).fill(CSV)
    await button('metadata.importPastedCsv').click()

    // No key: said on the step and in every script, with the blank checks kept.
    await expect(state).toHaveText(t('record.duplicates.no_key'))
    let code = await scripts(page, step)
    // Offered whatever the chosen languages, with what it does said first.
    await page.getByRole('tab', { name: t('resultsScript.title') }).click()
    await expect(page.locator('.results-note')).toHaveText(
      t('resultsScript.help'),
    )
    await expect(page.locator('.code-preview pre')).toContainText('local({')
    for (const script of Object.values(code)) {
      expect(script).toContain(t('coverage.duplicates.no_key'))
      expect(script).toContain('flag_household_id_misid')
      expect(script).not.toMatch(/flag_\w*(_dupid|_duplicate)/)
    }

    await step('variables')
    await section.getByLabel(t('record.unit')).selectOption('person')
    await section.getByLabel(t('record.addKey')).selectOption({
      label: 'household_id',
    })
    await section.getByLabel(t('record.addKey')).selectOption({
      label: 'person_id',
    })
    await expect(state).toHaveText(t('record.duplicates.included'))

    // A rule that cannot be run is explained and not accepted.
    await step('rules')
    await rules.getByLabel(t('ruleForm.name')).fill('Harvest above planting')
    await condition.fill('harvested more than planted')
    await expect(rules).toContainText(t('ruleForm.problem.unparsed'))
    await expect(condition).toHaveAttribute('aria-invalid', 'true')
    await button('ruleForm.add').click()
    await expect(rules.getByRole('alert')).toContainText(
      t('ruleForm.reason_required'),
    )
    await expect(rules).toContainText(t('ruleForm.none'))

    // A half-written rule is kept across a refresh.
    await condition.fill('harvested_area_ha > planted_area_ha')
    await expect(rules).toContainText(t('ruleForm.runnable'))
    await expect(page.locator('.autosave-status')).toHaveAttribute(
      'data-state',
      'kept',
    )
    await page.reload()
    await button('recovery.restore').click()
    await expect(condition).toHaveValue('harvested_area_ha > planted_area_ha')
    await rules.getByLabel(t('ruleForm.reason')).fill('Area <b>planted</b>')
    await button('ruleForm.add').click()
    await expect(rules.locator('.comparison-list')).toContainText(
      'Area <b>planted</b>',
    )
    await expect(condition).toHaveValue('')

    await button('ruleForm.editRule', {
      name: 'Harvest above planting',
    }).click()
    await rules.getByLabel(t('ruleForm.name')).fill('Harvest check')
    await button('ruleForm.update').click()
    await expect(rules.locator('.comparison-list li')).toHaveCount(1)
    await page.screenshot({
      path: info.outputPath(`rules-${language}.png`),
      fullPage: true,
    })

    code = await scripts(page, step)
    for (const script of Object.values(code)) {
      expect(script).toContain('flag_step_rule_r1_consistency')
      expect(script).toContain('flag_record_key_duplicate')
      expect(script).not.toContain(t('coverage.duplicates.no_key'))
    }

    // Saved, and opened again where nothing is stored.
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      button('projectFile.save').click(),
    ])
    const saved = readFileSync(await file.path(), 'utf8')
    await button('stored.delete').click()
    await button('stored.confirm').click()
    await page.reload()
    await page.locator('.ui-language-selector select').selectOption(language)
    const path = info.outputPath('saved.json')
    writeFileSync(path, saved)
    const chooser = page.waitForEvent('filechooser')
    await button('projectFile.open').click()
    await (await chooser).setFiles(path)
    await step('variables')
    await expect(section.getByLabel(t('record.unit'))).toHaveValue('person')
    await expect(section.locator('.record-key-list code')).toHaveText([
      'household_id',
      'person_id',
    ])
    await page.screenshot({
      path: info.outputPath(`record-key-${language}.png`),
      fullPage: true,
    })

    // A removed key variable is announced and never shortens the key.
    await button('record.removeKey', { variable: 'person_id' }).click()
    await section.getByLabel(t('record.addKey')).selectOption({
      label: 'person_id',
    })
    await step('rules')
    await expect(rules.locator('.comparison-list')).toContainText(
      'Harvest check',
    )
    await button('ruleForm.removeRule', { name: 'Harvest check' }).click()
    await expect(rules).toContainText(t('ruleForm.none'))
  })
}
