import { describe, expect, it } from 'vitest'
import {
  createInitialProjectMetadata,
  createSummaryReport,
  importCsvDictionaryText,
} from '../../src/app/state/appState'
import {
  createDefaultCleaningPlanFromVariables,
  loadDefaultRules,
} from '../../src/rules'
import { translateStepRationale } from '../../src/i18n'
import { buildPlan } from '../exec/harness'

const csv = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
  'age,Age,count,analysis,,,15,120,',
].join('\n')

const ids = ['range_check_from_metadata', 'non_negative_quantity_check']

describe('two range rules in one step', () => {
  const plan = buildPlan(csv)
  const step = plan.steps.find(({ type }) => type === 'range_check')!
  const rule = (id: string) => loadDefaultRules().find((r) => r.id === id)!

  it('lists both rules in the summary report, in English and French', () => {
    const report = (language: 'en' | 'fr') =>
      createSummaryReport(
        createInitialProjectMetadata(),
        [],
        plan,
        undefined,
        language,
      )

    expect(report('en')).toContain('- Range check from metadata')
    expect(report('en')).toContain('- Non-negative quantity check')
    expect(report('fr')).toContain(
      '- Controle d intervalle a partir des metadonnees',
    )
    expect(report('fr')).toContain('- Controle des quantites non negatives')
  })

  it('keeps both rationales, in English and French', () => {
    const english = translateStepRationale('en', step)
    const french = translateStepRationale('fr', step)

    for (const id of ids) {
      expect(english).toContain(rule(id).rationale)
    }
    for (const id of ids) {
      const alone = translateStepRationale('fr', {
        ...step,
        rationale: rule(id).rationale,
        parameters: { ruleId: id },
      })
      expect(french).toContain(alone)
    }
  })

  it('counts both rules among the rules the plan uses', () => {
    // A rule that only the second entry supports must still be reported.
    const rules = loadDefaultRules().map((r) =>
      r.id === 'non_negative_quantity_check'
        ? {
            ...r,
            recommendation: 'recommended' as const,
            rendererSupport: { r: { status: 'partial' as const, note: 'x' } },
          }
        : r,
    )
    const { variables } = importCsvDictionaryText(csv, 'synthetic')
    const built = createDefaultCleaningPlanFromVariables(variables, { rules })

    expect(built.capabilityMatrix.range_check?.r).toMatchObject({
      status: 'partial',
    })
  })
})
