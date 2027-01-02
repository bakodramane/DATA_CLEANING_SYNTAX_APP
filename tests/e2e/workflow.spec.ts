import { expect, test } from '@playwright/test'
import { strToU8, zipSync } from 'fflate'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

async function openMetadataStep(page: import('@playwright/test').Page) {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Cleaning Syntax Generator' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Metadata input' }),
  ).toBeVisible()
}

async function continueToExportFromVariables(
  page: import('@playwright/test').Page,
) {
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Rule recommendation review' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Cleaning Plan preview' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Syntax preview' }),
  ).toBeVisible()
}

async function addManualVariable(
  page: import('@playwright/test').Page,
  variable: {
    name: string
    label: string
    type: string
    valueLabels?: string
    missingCodes?: string
    validMin?: string
    validMax?: string
  },
) {
  await page.getByLabel('Variable name').fill(variable.name)
  await page.getByLabel('Variable label').fill(variable.label)
  await page.getByLabel('Variable type').selectOption(variable.type)
  await page.getByLabel('Variable role').selectOption('analysis')
  await page.getByLabel('Value labels').fill(variable.valueLabels ?? '')
  await page.getByLabel('Missing-value codes').fill(variable.missingCodes ?? '')
  await page.getByLabel('Valid minimum').fill(variable.validMin ?? '')
  await page.getByLabel('Valid maximum').fill(variable.validMax ?? '')
  await page.getByRole('button', { name: 'Add manual variable' }).click()
  await expect(page.getByText(variable.name, { exact: true })).toBeVisible()
}

test('wizard guidance and empty states appear in English and French', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByText(
      'The project name appears in generated scripts, file names, and the summary report',
    ),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Metadata' }).click()
  await expect(
    page.getByText('Files are processed locally in your browser.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Variables' }).click()
  await expect(
    page.getByText('No variables are ready to review yet.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Rules' }).click()
  await expect(
    page.getByText('No rule recommendations are available yet.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Cleaning Plan' }).click()
  await expect(
    page.getByText('No Cleaning Plan has been generated yet.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Syntax' }).click()
  await expect(
    page.getByText('No syntax preview has been generated yet.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Export' }).click()
  await expect(
    page.getByText('Generate a Cleaning Plan before exporting.'),
  ).toBeVisible()

  await page.getByLabel('Interface language').selectOption('fr')
  await page.getByRole('button', { name: 'Projet' }).click()
  await expect(
    page.getByText('Le nom du projet apparait dans les scripts generes'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Variables' }).click()
  await expect(
    page.getByText('Aucune variable n est prete pour la revue.'),
  ).toBeVisible()
})

test('demo dictionary workflow reaches export', async ({ page }) => {
  await openMetadataStep(page)
  await page
    .getByRole('button', { name: 'Load demo household survey dictionary' })
    .click()

  await continueToExportFromVariables(page)

  for (const language of ['SPSS v18', 'Stata v14', 'R', 'Python']) {
    await page.getByRole('tab', { name: language }).click()
    await expect(page.locator('.code-preview pre')).toContainText(
      language === 'SPSS v18'
        ? 'SPSS'
        : language === 'Stata v14'
          ? 'Stata'
          : language,
    )
  }

  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Export and download' }),
  ).toBeVisible()
  await expect(page.getByText('Script for SPSS v18.')).toBeVisible()
  await expect(page.getByText('Script for Stata v14.')).toBeVisible()
  await expect(
    page.getByText('Plain-language documentation for reviewer sign-off'),
  ).toBeVisible()
})

test('methodology preset selection updates rule defaults and completes workflow', async ({
  page,
}) => {
  await openMetadataStep(page)
  await page
    .getByRole('button', { name: 'Load demo household survey dictionary' })
    .click()

  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Rule recommendation review' }),
  ).toBeVisible()
  await expect(page.getByText('Methodology preset')).toBeVisible()
  await expect(page.locator('input[value="basic_validation"]')).toBeChecked()

  const tukeyRule = page.getByRole('checkbox', {
    name: /Tukey boxplot outlier flag/,
  })
  await expect(tukeyRule.first()).not.toBeChecked()

  await page.locator('input[value="validation_outlier_review"]').click()
  await page
    .getByRole('button', { name: 'Apply and keep my decisions' })
    .click()
  await expect(
    page.locator('input[value="validation_outlier_review"]'),
  ).toBeChecked()
  await expect(tukeyRule.first()).toBeChecked()

  await page.locator('input[value="analysis_ready_imputation"]').click()
  await page
    .getByRole('button', { name: 'Apply and keep my decisions' })
    .click()
  await expect(
    page.locator('input[value="analysis_ready_imputation"]'),
  ).toBeChecked()
  await expect(
    page.getByRole('checkbox', { name: /Hot-deck donor imputation/ }).first(),
  ).toBeChecked()

  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Cleaning Plan preview' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Syntax preview' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('heading', { name: 'Export and download' }),
  ).toBeVisible()

  const [summaryDownload] = await Promise.all([
    page.waitForEvent('download'),
    page
      .getByRole('button', { name: 'Download Plain-language summary report' })
      .click(),
  ])
  const summaryPath = await summaryDownload.path()
  const summaryContent = readFileSync(summaryPath!, 'utf8')

  expect(summaryContent).toContain('## Methodology preset')
  expect(summaryContent).toContain('Analysis-ready with imputation suggestions')
})

test('manual-entry workflow generates syntax and export content', async ({
  page,
}) => {
  await openMetadataStep(page)

  await addManualVariable(page, {
    name: 'age',
    label: 'Age in completed years',
    type: 'continuous',
    validMin: '0',
    validMax: '120',
  })
  await addManualVariable(page, {
    name: 'sex',
    label: 'Respondent sex',
    type: 'nominal',
    valueLabels: '1=Male; 2=Female',
  })
  await addManualVariable(page, {
    name: 'income',
    label: 'Monthly income',
    type: 'continuous',
    missingCodes: "-8=Don't know; -9=Refused",
    validMin: '0',
  })

  await page.getByRole('button', { name: 'Edit' }).first().click()
  await page.getByLabel('Variable label').fill('Age of respondent')
  await page.getByRole('button', { name: 'Update manual variable' }).click()
  await expect(page.getByText('Age of respondent')).toBeVisible()

  await page.getByRole('button', { name: 'Remove' }).first().click()
  await expect(page.locator('.manual-variable-row')).toHaveCount(2)

  await page.getByRole('button', { name: 'Continue' }).click()
  await continueToExportFromVariables(page)

  for (const language of ['R', 'Stata v14']) {
    await page.getByRole('tab', { name: language }).click()
    await expect(page.locator('.code-preview pre')).toContainText(
      language === 'Stata v14' ? 'Stata' : 'R',
    )
  }

  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('button', { name: 'Download Cleaning Plan JSON' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Download R script' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Download Stata do-file' }),
  ).toBeVisible()
})

test('manual-entry validation reports blank and duplicate names', async ({
  page,
}) => {
  await openMetadataStep(page)

  await page.getByRole('button', { name: 'Add manual variable' }).click()
  await expect(page.getByText('The variable name is required.')).toBeVisible()

  await addManualVariable(page, {
    name: 'age',
    label: 'Age',
    type: 'continuous',
  })

  await page.getByLabel('Variable name').fill('age')
  await page.getByLabel('Variable label').fill('Duplicate age')
  await page.getByLabel('Variable type').selectOption('continuous')
  await page.getByRole('button', { name: 'Add manual variable' }).click()
  await expect(
    page.getByText('This variable name is already used.'),
  ).toBeVisible()

  await page.getByLabel('Variable name').fill('age2')
  await page.getByRole('button', { name: 'Add manual variable' }).click()
  await expect(page.getByText('age2', { exact: true })).toBeVisible()
})

test('CSV paste and Excel upload workflows still import variables', async ({
  page,
}, testInfo) => {
  await openMetadataStep(page)
  await page
    .getByLabel('Paste CSV dictionary text')
    .fill(
      [
        'variable_name,variable_label,data_type,role',
        'age,Age in completed years,integer,analysis',
        'sex,Sex,integer,analysis',
      ].join('\n'),
    )
  await page.getByRole('button', { name: 'Import pasted CSV' }).click()
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await expect(page.getByText('age', { exact: true })).toBeVisible()

  await openMetadataStep(page)
  const workbookPath = testInfo.outputPath('manual-smoke-dictionary.xlsx')
  writeFileSync(workbookPath, createMinimalXlsx())
  await page.locator('input[type="file"]').setInputFiles(workbookPath)
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await expect(page.getByText('sex', { exact: true })).toBeVisible()
})

test('DDI XML upload workflow reaches syntax preview', async ({ page }) => {
  await openMetadataStep(page)
  const fixturePath = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'fixtures',
    'dictionaries',
    'ddi-household-codebook.xml',
  )

  await page.locator('input[type="file"]').setInputFiles(fixturePath)
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await expect(page.getByText('age', { exact: true })).toBeVisible()
  await page.getByLabel('Type for sex').selectOption('nominal')
  await page.getByLabel('Role for household_id').selectOption('identifier')

  await continueToExportFromVariables(page)

  for (const language of ['SPSS v18', 'Stata v14', 'R', 'Python']) {
    await page.getByRole('tab', { name: language }).click()
    await expect(page.locator('.code-preview pre')).toContainText(
      language === 'SPSS v18'
        ? 'SPSS'
        : language === 'Stata v14'
          ? 'Stata'
          : language,
    )
  }

  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(
    page.getByRole('button', { name: 'Download Cleaning Plan JSON' }),
  ).toBeVisible()
})

test('statistical package uploads show privacy warning and safe fallback', async ({
  page,
}, testInfo) => {
  await openMetadataStep(page)
  await expect(
    page.getByText('SPSS and Stata files may contain confidential microdata.'),
  ).toBeVisible()
  await expect(
    page.getByText(
      'Upload CSV, Excel, DDI XML, Stata DTA, or SPSS SAV metadata',
    ),
  ).toBeVisible()

  const dtaPath = testInfo.outputPath('unsupported.dta')
  writeFileSync(dtaPath, Buffer.from([1, 2, 3, 4]))
  await page.locator('input[type="file"]').setInputFiles(dtaPath)
  await expect(
    page.getByText(
      'Direct metadata extraction from this file was not possible.',
    ),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Metadata input' }),
  ).toBeVisible()

  const savPath = testInfo.outputPath('unsupported.sav')
  writeFileSync(savPath, Buffer.from([5, 6, 7, 8]))
  await page.locator('input[type="file"]').setInputFiles(savPath)
  await expect(
    page.getByText(
      'Direct metadata extraction from this file was not possible.',
    ),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Metadata input' }),
  ).toBeVisible()
})

test('French language selection persists and preserves demo workflow state', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Cleaning Syntax Generator' }),
  ).toBeVisible()
  await page.getByLabel('Interface language').selectOption('fr')
  await expect(
    page.getByRole('heading', { name: "Générateur de syntaxe d'apurement" }),
  ).toBeVisible()
  await expect(page.getByText('Informations sur le projet')).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('heading', { name: "Générateur de syntaxe d'apurement" }),
  ).toBeVisible()
  await expect(page.getByLabel("Langue de l'interface")).toHaveValue('fr')

  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Saisie des métadonnées')).toBeVisible()
  await page
    .getByRole('button', {
      name: 'Charger le dictionnaire de démonstration ménage/travail',
    })
    .click()
  await expect(page.getByText('Revue des variables')).toBeVisible()
  await expect(page.getByText('household_id', { exact: true })).toBeVisible()

  await page.getByLabel("Langue de l'interface").selectOption('en')
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await expect(page.getByText('household_id', { exact: true })).toBeVisible()

  await page.getByLabel('Interface language').selectOption('fr')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Revue des règles recommandées')).toBeVisible()
  await expect(
    page.getByText('Conserver le libelle de variable').first(),
  ).toBeVisible()
  await page
    .getByText('Voir les règles bloquées et les explications')
    .first()
    .click()
  await expect(
    page.getByText('Les identifiants ne doivent pas etre imputes').first(),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText("Aperçu du Plan d'apurement")).toBeVisible()
  await expect(
    page.getByText('Les libelles des variables d enquete').first(),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Aperçu de la syntaxe')).toBeVisible()

  for (const language of ['SPSS v18', 'Stata v14', 'R', 'Python']) {
    await page.getByRole('tab', { name: language }).click()
    await expect(page.locator('.code-preview pre')).toContainText(
      language === 'SPSS v18'
        ? 'SPSS'
        : language === 'Stata v14'
          ? 'Stata'
          : language,
    )
    await expect(page.locator('.code-preview pre')).toContainText(
      "Syntaxe d'apurement",
    )
    await expect(page.locator('.code-preview pre')).toContainText(
      'Justification',
    )
  }

  await page.getByLabel("Langue de l'interface").selectOption('en')
  await expect(page.locator('.code-preview pre')).toContainText(
    'Survey Microdata Cleaning Syntax',
  )
  await expect(page.locator('.code-preview pre')).toContainText('Rationale')

  await page.getByLabel('Interface language').selectOption('fr')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Exportation et téléchargement')).toBeVisible()
  await expect(page.getByText('Script pour SPSS v18.')).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Télécharger Syntaxe SPSS' }),
  ).toBeVisible()
})

function createMinimalXlsx(): Buffer {
  const rows = [
    ['variable_name', 'variable_label', 'data_type', 'role'],
    ['age', 'Age in completed years', 'integer', 'analysis'],
    ['sex', 'Sex of household member', 'integer', 'analysis'],
  ]
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
        '<Default Extension="xml" ContentType="application/xml"/>',
        '</Types>',
      ].join(''),
    ),
    '_rels/.rels': strToU8(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
        '</Relationships>',
      ].join(''),
    ),
    'xl/workbook.xml': strToU8(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
        '<sheets><sheet name="Dictionary" sheetId="1" r:id="rId1"/></sheets>',
        '</workbook>',
      ].join(''),
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/worksheets/sheet1.xml"/>',
        '</Relationships>',
      ].join(''),
    ),
    'xl/worksheets/sheet1.xml': strToU8(renderWorksheet(rows)),
  }

  return Buffer.from(zipSync(files))
}

function renderWorksheet(rows: string[][]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>',
    rows
      .map(
        (row, rowIndex) =>
          `<row r="${rowIndex + 1}">${row
            .map(
              (cell, columnIndex) =>
                `<c r="${columnName(columnIndex)}${rowIndex + 1}" t="inlineStr"><is><t>${escapeXml(cell)}</t></is></c>`,
            )
            .join('')}</row>`,
      )
      .join(''),
    '</sheetData></worksheet>',
  ].join('')
}

function columnName(index: number): string {
  let remaining = index + 1
  let name = ''

  while (remaining > 0) {
    const remainder = (remaining - 1) % 26
    name = String.fromCharCode(65 + remainder) + name
    remaining = Math.floor((remaining - 1) / 26)
  }

  return name
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

test('a condition the tool cannot read is shown as a review note in English and French', async ({
  page,
}) => {
  await openMetadataStep(page)
  await page
    .getByLabel('Paste CSV dictionary text')
    .fill(
      [
        'variable_name,variable_label,data_type,role,skip_pattern',
        'employed,Employed,nominal,analysis,',
        'hours,Hours worked,count,analysis,Ask if respondent is employed',
      ].join('\n'),
    )
  await page.getByRole('button', { name: 'Import pasted CSV' }).click()
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(
    page.getByText(
      /Condition of step "step_hours_skip_pattern_check" requires adaptation: .*No check was generated/,
    ),
  ).toBeVisible()

  await page.getByLabel('Interface language').selectOption('fr')
  await expect(
    page.getByText(
      /La condition de l'étape "step_hours_skip_pattern_check" doit être adaptée : .*Aucun contrôle n'a été généré/,
    ),
  ).toBeVisible()
})

test('keeps a rule decision after an edit elsewhere and a preset change', async ({
  page,
}) => {
  await openMetadataStep(page)
  await page.getByRole('button', { name: /demo/i }).click()
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  const duplicateRule = page
    .locator('.rule-group', {
      has: page.getByRole('heading', { name: 'household_id', exact: true }),
    })
    .getByRole('checkbox', { name: /duplicate/i })
  await duplicateRule.uncheck()

  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByLabel(/sex.*type|type.*sex/i).selectOption('binary')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(duplicateRule).not.toBeChecked()

  await page.getByRole('radio', { name: /Analysis-ready/ }).click()
  await page
    .getByRole('button', { name: 'Apply and keep my decisions' })
    .click()
  await expect(duplicateRule).not.toBeChecked()
})

test('check counts are shown per language in the syntax and export steps', async ({
  page,
}) => {
  await page.goto('/')
  const steps = page.locator('.stepper-button')
  await steps.nth(1).click()
  await page
    .getByRole('button', { name: 'Load demo household survey dictionary' })
    .click()
  await steps.nth(5).click()
  await page.getByRole('tab', { name: 'Stata v14' }).click()

  const stata = page.getByRole('region', {
    name: 'What the Stata v14 script checks',
  })
  await expect(stata).toContainText('has not run the script')
  await expect(stata).toContainText('Verification: not run.')
  await expect(stata).toContainText('Requiring adaptation (review note only)')
  await expect(stata).not.toContainText('completed')

  await steps.nth(6).click()
  await expect(page.locator('.coverage')).toHaveCount(4)

  await page.getByLabel('Interface language').selectOption('fr')
  await expect(
    page.getByRole('region', { name: 'Ce que contrôle le script SPSS v18' }),
  ).toContainText('Non exécutés dans IBM SPSS.')
})
