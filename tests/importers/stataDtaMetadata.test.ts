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
  parseStataDtaMetadata,
} from '../../src/importers'
import {
  createSyntheticTaggedStataDta,
  tagText,
  tagBytes,
  uint16,
  uint32,
  ascii,
  concatBytes,
} from '../fixtures/stataDta'

describe('parseStataDtaMetadata', () => {
  it('returns a clear fallback warning for unsupported or malformed DTA files', () => {
    const result = parseStataDtaMetadata(new Uint8Array([1, 2, 3, 4]), {
      sourceName: 'malformed.dta',
    })

    expect(result.variables).toEqual([])
    expect(result.sourceType).toBe('stata_dta')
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

  it('imports synthetic tagged Stata metadata without reading records', () => {
    const result = parseStataDtaMetadata(createSyntheticTaggedStataDta(), {
      sourceName: 'synthetic-minimal.dta',
    })
    const householdId = result.variables.find(
      (variable) => variable.name === 'household_id',
    )
    const age = result.variables.find((variable) => variable.name === 'age')
    const sex = result.variables.find((variable) => variable.name === 'sex')

    expect(result.importedVariableCount).toBe(3)
    expect(result.originalRowCount).toBe(0)
    expect(result.sourceType).toBe('stata_dta')
    expect(result.sourceMetadata).toMatchObject({
      fileLabel: 'Synthetic household metadata',
      recordsRead: false,
      release: '118',
    })
    expect(householdId).toMatchObject({
      label: 'Household identifier',
      type: 'identifier',
      role: 'identifier',
      storageType: 'str12',
    })
    expect(age).toMatchObject({
      label: 'Age in completed years',
      storageType: 'int',
    })
    expect(sex?.sourceMetadata?.notes?.join(' ')).toContain('value label set')
    expect(result.warnings.map((warning) => warning.code)).toEqual(
      expect.arrayContaining([
        'privacy_notice',
        'unsupported_package_metadata',
        'missing_metadata_review_required',
      ]),
    )
  })

  it('imports MVP text value labels when present in a synthetic Stata label section', () => {
    const result = parseStataDtaMetadata(
      createSyntheticTaggedStataDta({
        valueLabelsText: 'sex_lbl: 1=Male; 2=Female; 9=No response',
      }),
    )
    const sex = result.variables.find((variable) => variable.name === 'sex')

    expect(sex?.valueLabels).toEqual([
      { value: 1, label: 'Male' },
      { value: 2, label: 'Female' },
      { value: 9, label: 'No response' },
    ])
    expect(result.warnings.map((warning) => warning.code)).not.toContain(
      'unsupported_package_metadata',
    )
  })

  it('returns fallback when tagged Stata metadata has only unnamed variables', () => {
    const result = parseStataDtaMetadata(
      createSyntheticTaggedStataDta({
        variableNames: ['', '', ''],
        valueLabelNames: ['', '', ''],
      }),
    )

    expect(result.variables).toEqual([])
    expect(result.warnings.map((warning) => warning.code)).toEqual(
      expect.arrayContaining([
        'missing_variable_name',
        'empty_dictionary',
        'metadata_only_fallback',
      ]),
    )
  })

  it('returns fallback when a required tagged Stata section is malformed', () => {
    const result = parseStataDtaMetadata(
      concatBytes([
        ascii('<stata_dta>'),
        tagText('release', '118'),
        tagText('byteorder', 'LSF'),
        tagBytes('K', uint16(1)),
        tagBytes('N', uint32(0)),
        ascii('<variable_types>'),
        ascii('</stata_dta>'),
      ]),
    )

    expect(result.variables).toEqual([])
    expect(result.warnings.map((warning) => warning.code)).toEqual(
      expect.arrayContaining([
        'malformed_statistical_package',
        'metadata_only_fallback',
      ]),
    )
  })

  it('feeds imported Stata metadata into Cleaning Plan and script rendering', () => {
    const importResult = parseStataDtaMetadata(createSyntheticTaggedStataDta())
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
