import { describe, expect, it } from 'vitest'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDefaultSelectedRuleIds,
  createInitialProjectMetadata,
  importCsvDictionaryText,
} from '../../src/app/state/appState'
import { buildPlan, runScenario, type Scenario } from './harness'

const header =
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern'

async function flags(scenario: Scenario) {
  const results = await runScenario(scenario)

  return [results.r, results.python].map((result) =>
    result.ok ? result.flags : result.error,
  )
}

// N1: valid ages are 15 to 120, so 10 and 130 breach and 20 does not.
describe('range check with a minimum above zero', () => {
  const csv = [header, 'age,Age,count,analysis,,,15,120,'].join('\n')
  const rows = [{ age: 10 }, { age: 20 }, { age: 130 }]

  it.each([
    [[]],
    [['range_check_from_metadata']],
    [['non_negative_quantity_check']],
  ])('keeps both breaches with %j deselected', async (deselected) => {
    const project = createInitialProjectMetadata()
    const { variables } = importCsvDictionaryText(csv, 'synthetic')
    const context = buildRuleEngineContext(project)
    const selected = createDefaultSelectedRuleIds(variables, context)
    selected.age = selected.age.filter((id) => !deselected.includes(id))
    const plan = createCleaningPlanFromSelectedRules(
      project,
      variables,
      selected,
      context,
    )

    for (const result of await flags({ plan, rows })) {
      expect(result).toMatchObject({ flag_age_range: [1, 0, 1] })
    }
  })

  it('loses no breach in a hand-made plan with two range steps', async () => {
    const plan = buildPlan(csv)
    const range = plan.steps.find(({ type }) => type === 'range_check')!
    plan.steps.push({
      ...range,
      id: 'second',
      parameters: { min: 0, max: 120 },
    })

    for (const result of await flags({ plan, rows })) {
      expect(result).toMatchObject({
        flag_age_range: [1, 0, 1],
        flag_age_range_2: [0, 0, 1],
      })
    }
  })
})

describe('names that are reserved somewhere', () => {
  it('run in R and Python', async () => {
    const plan = buildPlan(
      [
        header,
        'if,If,count,analysis,,99,0,9,',
        'TRUE,True,count,analysis,,,0,9,',
        'in,In,nominal,analysis,1=a; 2=b,,,,',
        '_x,X,count,analysis,,,0,9,if > 1',
        'next,Next,continuous,analysis,,,0,900,',
      ].join('\n'),
      'analysis_ready_imputation',
    )
    const rows = Array.from({ length: 40 }, (_, i) => ({
      if: i % 7 === 0 ? null : i % 5,
      TRUE: i % 9 === 0 ? null : (i % 3) + 1,
      in: (i % 2) + 1,
      _x: i % 11 === 0 ? null : i % 4,
      next: i % 8 === 0 ? null : i + 0.5,
    }))
    const [r, python] = await flags({ plan, rows })

    expect(r).toHaveProperty('flag__x_skip_pattern')
    expect(python).toHaveProperty('flag__x_skip_pattern')
  })

  // A data column named like a temporary object must not replace it.
  it('are not confused with temporary objects', async () => {
    const plan = buildPlan(
      [header, 'v,V,continuous,analysis,,,,,'].join('\n'),
      'validation_outlier_review',
    )
    // Outliers need at least 20 valid values.
    const values = [...Array.from({ length: 24 }, (_, i) => i + 1), 500]
    const rows = values.map((v) => ({
      v,
      v_median: 1000,
      v_upper_tukey: 0,
      v_mad: 0,
    }))

    for (const result of await flags({ plan, rows })) {
      expect(result).toMatchObject({
        flag_v_outlier_tukey: values.map((v) => (v === 500 ? 1 : 0)),
        flag_v_outlier_mad: values.map((v) => (v === 500 ? 1 : 0)),
      })
    }
  })
})
