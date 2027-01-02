import { describe, expect, it } from 'vitest'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDefaultSelectedRuleIds,
  createInitialProjectMetadata,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import { validateCleaningPlan } from '../../src/core'
import {
  STATISTICAL_PACKAGE_PRIVACY_WARNING,
  parseSpssSavMetadata,
} from '../../src/importers'
import {
  createSyntheticSpssSav,
  createHeader,
  variableRecord,
  terminatorRecord,
  spssFormat,
  numericSpssValue,
  int32,
  ascii,
  concatBytes,
} from '../fixtures/spssSav'

describe('parseSpssSavMetadata', () => {
  it('returns a clear fallback warning for unsupported or malformed SAV files', () => {
    const result = parseSpssSavMetadata(new Uint8Array([1, 2, 3, 4]), {
      sourceName: 'malformed.sav',
    })

    expect(result.variables).toEqual([])
    expect(result.sourceType).toBe('spss_sav')
    expect(result.originalRowCount).toBe(0)
    expect(result.privacyWarning?.message).toBe(
      STATISTICAL_PACKAGE_PRIVACY_WARNING,
    )
    expect(result.warnings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'privacy_notice' }),
        expect.objectContaining({ code: 'unsupported_statistical_package' }),
        expect.objectContaining({ code: 'metadata_only_fallback' }),
      ]),
    )
  })

  it('returns fallback when an SPSS signature is present but the header is incomplete', () => {
    const result = parseSpssSavMetadata(ascii('$FL2'))

    expect(result.variables).toEqual([])
    expect(result.warnings.map((warning) => warning.code)).toEqual(
      expect.arrayContaining([
        'malformed_statistical_package',
        'metadata_only_fallback',
      ]),
    )
  })

  it('imports synthetic SPSS SAV dictionary metadata without reading records', () => {
    const result = parseSpssSavMetadata(createSyntheticSpssSav(), {
      sourceName: 'synthetic-minimal.sav',
    })
    const householdId = result.variables.find(
      (variable) => variable.name === 'HHID',
    )
    const sex = result.variables.find((variable) => variable.name === 'SEX')

    expect(result.importedVariableCount).toBe(3)
    expect(result.originalRowCount).toBe(0)
    expect(result.sourceType).toBe('spss_sav')
    expect(result.sourceMetadata).toMatchObject({
      fileLabel: 'Synthetic SPSS metadata',
      recordsRead: false,
    })
    expect(householdId).toMatchObject({
      label: 'Household identifier',
      type: 'identifier',
      role: 'identifier',
      storageType: 'string(8)',
    })
    expect(sex?.valueLabels).toEqual([
      { value: 1, label: 'Male' },
      { value: 2, label: 'Female' },
      { value: 9, label: 'No response' },
    ])
    expect(sex?.declaredMissingCodes).toEqual([
      { value: 9, label: 'No response', category: 'item_nonresponse' },
    ])
    expect(sex).toMatchObject({
      type: 'nominal',
      storageType: 'numeric',
    })
    expect(result.warnings.map((warning) => warning.code)).toContain(
      'privacy_notice',
    )
  })

  it('warns for SPSS range-based user-missing metadata without importing records', () => {
    const result = parseSpssSavMetadata(
      concatBytes([
        createHeader(),
        variableRecord({
          name: 'INCOME',
          type: 0,
          label: 'Income',
          missingValues: [numericSpssValue(-99), numericSpssValue(-90)],
          missingValueCount: -2,
          printFormat: spssFormat(5, 8, 0),
          writeFormat: spssFormat(5, 8, 0),
        }),
        terminatorRecord(),
      ]),
    )
    const income = result.variables.find(
      (variable) => variable.name === 'INCOME',
    )

    expect(income?.declaredMissingCodes).toEqual([])
    expect(result.warnings.map((warning) => warning.code)).toContain(
      'unsupported_package_metadata',
    )
    expect(result.sourceMetadata).toMatchObject({ recordsRead: false })
  })

  it('keeps parsed SPSS variables while warning about unsupported dictionary records', () => {
    const result = parseSpssSavMetadata(
      concatBytes([
        createHeader(),
        variableRecord({
          name: 'AGE',
          type: 0,
          label: 'Age',
          printFormat: spssFormat(5, 8, 0),
          writeFormat: spssFormat(5, 8, 0),
        }),
        int32(12345),
      ]),
    )

    expect(result.importedVariableCount).toBe(1)
    expect(result.warnings.map((warning) => warning.code)).toContain(
      'unsupported_package_metadata',
    )
  })

  it('feeds imported SPSS metadata into Cleaning Plan and script rendering', () => {
    const importResult = parseSpssSavMetadata(createSyntheticSpssSav())
    const project = createInitialProjectMetadata()
    const context = buildRuleEngineContext(project)
    const selectedRuleIds = createDefaultSelectedRuleIds(
      importResult.variables,
      context,
    )
    const plan = createCleaningPlanFromSelectedRules(
      project,
      importResult.variables,
      selectedRuleIds,
      context,
    )
    const validation = validateCleaningPlan(plan)
    const scripts = renderScriptsForPlan(plan, ['r', 'stata14'])

    expect(validation.valid).toBe(true)
    expect(plan.steps.length).toBeGreaterThan(0)
    expect(scripts.r?.content).toContain('Generated target: R')
    expect(scripts.stata14?.content).toContain('Stata')
  })
})
