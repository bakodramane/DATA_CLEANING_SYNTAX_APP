import { expect, test, type Page } from '@playwright/test'

const next = (page: Page) =>
  page.getByRole('button', { name: 'Continue', exact: true }).click()
const step = (page: Page, name: RegExp) =>
  page.getByRole('button', { name }).first().click()

const group = (page: Page, variable: string) =>
  page.locator('.rule-group', {
    has: page.getByRole('heading', { name: variable, exact: true }),
  })
const notice = (page: Page) => page.locator('.change-notice')
const dialog = (page: Page) => page.getByRole('dialog')

async function loadDemo(page: Page) {
  await page.goto('/')
  await next(page)
  await page
    .getByRole('button', { name: 'Load demo household survey dictionary' })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
}

async function addVariable(page: Page, name: string) {
  await page.getByLabel('Variable name').fill(name)
  await page.getByLabel('Variable type').selectOption('count')
  await page.getByLabel('Valid minimum').fill('0')
  await page.getByRole('button', { name: 'Add manual variable' }).click()
}

const row = (page: Page, name: string) =>
  page.locator('.manual-variable-row', {
    has: page.getByText(name, { exact: true }),
  })

const duplicate = (page: Page) =>
  group(page, 'household_id').getByRole('checkbox', { name: /duplicate/i })
const tukey = (page: Page) =>
  group(page, 'age').getByRole('checkbox', { name: /Tukey/ })

test('a decision stays through an edit, an addition and a removal', async ({
  page,
}) => {
  await loadDemo(page)
  await next(page)
  await duplicate(page).uncheck()
  await expect(
    group(page, 'household_id').getByText('Your decision: not selected'),
  ).toBeVisible()

  await step(page, /Variables/)
  await page.getByLabel(/type for sex/i).selectOption('binary')
  await step(page, /Metadata/)
  await addVariable(page, 'extra')
  await expect(notice(page)).toContainText(/Rules newly selected: \d+/)
  await row(page, 'extra').getByRole('button', { name: 'Remove' }).click()
  await expect(notice(page)).toContainText('The variable was removed.')
  await expect(page.locator('[aria-live="polite"] .change-notice')).toHaveCount(
    1,
  )
  await page.getByRole('button', { name: 'Dismiss this notice' }).click()
  await expect(notice(page)).toHaveCount(0)
  await expect(page.locator('.change-notice-region')).toBeFocused()

  await step(page, /Rules/)
  await expect(duplicate(page)).not.toBeChecked()

  await page
    .getByRole('button', {
      name: /^Return to preset default: .*duplicate.* for household_id$/i,
    })
    .click()
  await expect(duplicate(page)).toBeChecked()
  await expect(duplicate(page)).toBeFocused()
  await expect(
    group(page, 'household_id').getByText('Preset default: selected').first(),
  ).toBeVisible()
})

test('a renamed variable keeps its decision, and notes are reported', async ({
  page,
}) => {
  await loadDemo(page)
  await step(page, /Metadata/)
  await addVariable(page, 'alpha')
  await page.getByLabel('Variable name').fill('follow_up')
  await page.getByLabel('Variable type').selectOption('count')
  await page.getByLabel('Skip-pattern note').fill('alpha > 0')
  await page.getByRole('button', { name: 'Add manual variable' }).click()
  await step(page, /Rules/)
  await group(page, 'alpha').getByRole('checkbox', { name: /Tukey/ }).check()

  await step(page, /Metadata/)
  await row(page, 'alpha').getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Variable name').fill('beta')
  await page.getByRole('button', { name: 'Update manual variable' }).click()
  await expect(notice(page)).toContainText('Checks that now need adaptation')
  await expect(notice(page)).toContainText('follow_up')

  await step(page, /Rules/)
  await expect(
    group(page, 'beta').getByRole('checkbox', { name: /Tukey/ }),
  ).toBeChecked()
  await expect(
    group(page, 'beta').getByText('Your decision: selected'),
  ).toBeVisible()

  // A removed variable's decision is listed and is not inherited.
  await step(page, /Metadata/)
  await row(page, 'beta').getByRole('button', { name: 'Remove' }).click()
  await addVariable(page, 'beta')
  await step(page, /Rules/)
  await expect(page.locator('.decision-list')).toContainText(
    'will not take effect again',
  )
  await expect(
    group(page, 'beta').getByRole('checkbox', { name: /Tukey/ }),
  ).not.toBeChecked()
})

test('a blocked decision is explained, listed, then restored', async ({
  page,
}) => {
  await loadDemo(page)
  await next(page)
  await expect(page.locator('.decision-list')).toHaveCount(0)
  await tukey(page).check()

  await step(page, /Variables/)
  await page.getByLabel(/type for age/i).selectOption('nominal')
  await expect(notice(page)).toContainText('Rules no longer selected')
  await expect(notice(page)).toContainText('not meaningful for nominal')

  await step(page, /Rules/)
  await expect(tukey(page)).toHaveCount(0)
  const list = page.locator('.decision-list')
  await expect(list).toContainText('age')
  await expect(list).toContainText('takes effect again')
  await expect(list).toContainText('not meaningful for nominal')

  await step(page, /Variables/)
  await page.getByLabel(/type for age/i).selectOption('count')
  await step(page, /Rules/)
  await expect(tukey(page)).toBeChecked()
  await expect(page.locator('.decision-list')).toHaveCount(0)
})

test('a preset change is previewed: cancel, keep or discard', async ({
  page,
}) => {
  await loadDemo(page)
  await next(page)
  await duplicate(page).uncheck()
  const outlier = page.locator('input[value="validation_outlier_review"]')
  const basic = page.locator('input[value="basic_validation"]')

  await outlier.click()
  await expect(dialog(page)).toContainText('Nothing has changed yet')
  await expect(dialog(page)).toContainText('Your decisions kept: 1')
  await dialog(page)
    .getByText(/Rules added: \d+/)
    .click()
  await expect(dialog(page)).toContainText('Tukey')
  await dialog(page)
    .getByRole('button', { name: /Cancel/ })
    .click()
  await expect(basic).toBeChecked()
  await expect(tukey(page)).not.toBeChecked()
  await expect(duplicate(page)).not.toBeChecked()

  await outlier.click()
  await dialog(page)
    .getByRole('button', { name: 'Apply and keep my decisions' })
    .click()
  await expect(outlier).toBeChecked()
  await expect(tukey(page)).toBeChecked()
  await expect(duplicate(page)).not.toBeChecked()

  await basic.click()
  await dialog(page)
    .getByRole('button', {
      name: 'Apply and discard my decisions (1 will be lost)',
    })
    .click()
  await expect(basic).toBeChecked()
  await expect(duplicate(page)).toBeChecked()

  await outlier.click()
  await expect(dialog(page)).toBeVisible()
  await expect(
    dialog(page).getByRole('button', { name: /discard/ }),
  ).toHaveCount(0)
})

test('the preset preview works from the keyboard', async ({ page }) => {
  await loadDemo(page)
  await next(page)
  const basic = page.locator('input[value="basic_validation"]')
  const outlier = page.locator('input[value="validation_outlier_review"]')
  const apply = dialog(page).getByRole('button', {
    name: 'Apply and keep my decisions',
  })

  await basic.focus()
  await page.keyboard.press('ArrowDown')
  await expect(apply).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(basic).toBeChecked()
  await expect(outlier).toBeFocused()

  await page.keyboard.press('Space')
  await expect(apply).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toHaveCount(0)
  await expect(outlier).toBeChecked()
  await expect(outlier).toBeFocused()
})

test('an import that would lose work asks first, and a failed one keeps it', async ({
  page,
}) => {
  await loadDemo(page)
  await page.getByLabel(/type for sex/i).selectOption('binary')
  await next(page)
  await duplicate(page).uncheck()
  await step(page, /Metadata/)
  await addVariable(page, 'extra')

  const demo = page.getByRole('button', {
    name: 'Load demo household survey dictionary',
  })
  await demo.click()
  await expect(dialog(page)).toContainText('Decisions on rules: 1')
  await expect(dialog(page)).toContainText('Variables added by hand: 1')
  await expect(dialog(page)).toContainText(
    'Variables with a corrected type or role: 1',
  )
  await expect(
    dialog(page).getByRole('button', { name: 'Keep my current work' }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(row(page, 'extra')).toBeVisible()
  await expect(demo).toBeFocused()

  await page.locator('input[type="file"]').setInputFiles({
    name: 'wrong.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('a,b\n1,2\n'),
  })
  await expect(page.getByText('nothing was replaced')).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
  await page.locator('input[type="file"]').setInputFiles({
    name: 'broken.xlsx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from('not a workbook'),
  })
  await expect(row(page, 'extra')).toBeVisible()
  await step(page, /Rules/)
  await expect(duplicate(page)).not.toBeChecked()

  await step(page, /Metadata/)
  await demo.click()
  await dialog(page)
    .getByRole('button', { name: 'Replace and lose this work' })
    .click()
  await step(page, /Rules/)
  await expect(duplicate(page)).toBeChecked()
  await expect(group(page, 'extra')).toHaveCount(0)
})

test('the main path works in French', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Interface language').selectOption('fr')
  const continuer = () =>
    page.getByRole('button', { name: 'Continuer', exact: true }).click()
  await continuer()
  const demo = page.getByRole('button', { name: /démonstration|exemple/i })
  await demo.click()
  await continuer()
  const rule = group(page, 'household_id').getByRole('checkbox', {
    name: /doublon|double/i,
  })
  await rule.uncheck()
  await expect(
    group(page, 'household_id').getByText('Votre décision : non sélectionnée'),
  ).toBeVisible()

  await page.locator('input[value="validation_outlier_review"]').click()
  await expect(dialog(page)).toContainText('Vos décisions conservées : 1')
  await dialog(page)
    .getByRole('button', { name: 'Appliquer et conserver mes décisions' })
    .click()
  await expect(rule).not.toBeChecked()

  await step(page, /Variables/)
  await page.locator('#age-type').selectOption('nominal')
  await expect(notice(page)).toContainText('Règles qui ne sont plus')
  await page.getByRole('button', { name: 'Fermer cet avis' }).click()

  await step(page, /Métadonnées/)
  await demo.click()
  await expect(dialog(page)).toContainText('Remplacer les variables')
  await dialog(page)
    .getByRole('button', { name: 'Conserver mon travail actuel' })
    .click()
  await step(page, /Règles/)
  await expect(rule).not.toBeChecked()
})
