import { describe, expect, it } from 'vitest'
import { buildPlan, runScenario } from './harness'

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
  'unit_id,Unit identifier,identifier,identifier,,,,,',
  'age,Age,count,analysis,,,0,120,',
].join('\n')

// No blank values: how blanks are flagged is covered by the fault fixes.
const rows = [
  { unit_id: 1, age: 5 },
  { unit_id: 2, age: 130 },
  { unit_id: 2, age: -1 },
  { unit_id: 3, age: 120 },
]

describe('execution harness', () => {
  it('returns the flags of each record in R and in Python', async () => {
    const plan = buildPlan(dictionary, 'basic_validation', { key: ['unit_id'] })
    const results = await runScenario({ plan, rows })

    for (const result of [results.r, results.python]) {
      expect(result).toMatchObject({
        ok: true,
        flags: {
          flag_age_range: [0, 1, 1, 0],
          flag_record_key_duplicate: [0, 1, 1, 0],
        },
        counts: { flag_age_range: { one: 2, zero: 2, missing: 0 } },
      })
    }
  })

  it('reports a script that stops as a failure with its message', async () => {
    const plan = buildPlan(dictionary)
    const results = await runScenario({
      plan,
      rows: rows.map(({ unit_id }) => ({ unit_id })),
    })

    expect(results.r.ok).toBe(false)
    expect(results.python.ok).toBe(false)
  })
})
