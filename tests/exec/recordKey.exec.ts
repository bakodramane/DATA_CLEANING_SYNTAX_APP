// F12 and the analyst's comparison rules, run on synthetic person-level data.
// PSPP is not SPSS: its results are an early warning only.
import { describe, expect, it } from 'vitest'
import { buildPlan, runScenario, type Row } from './harness'
import { psppInstalled, runPspp } from './pspp'

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max',
  'household_id,Household,identifier,identifier,,,,',
  'person_id,Person,identifier,identifier,,,,',
  'planted_area_ha,Planted,continuous,analysis,,999,0,',
  'harvested_area_ha,Harvested,continuous,analysis,,999,0,',
].join('\n')

const record = (
  household_id: number | null,
  person_id: number | null,
  planted_area_ha: number | null = 2,
  harvested_area_ha: number | null = 1,
): Row => ({ household_id, person_id, planted_area_ha, harvested_area_ha })

async function everywhere(plan: ReturnType<typeof buildPlan>, rows: Row[]) {
  const scenario = { plan, rows }
  const results = await runScenario(scenario)
  const runs = [results.r, results.python]

  if (psppInstalled) {
    runs.push(await runPspp(scenario))
  }

  return runs.map((run) => {
    if (!run.ok) {
      throw new Error(run.error)
    }

    return run.flags
  })
}

const key = ['household_id', 'person_id']

describe('F12: duplicate records in a person-level file', () => {
  it('does not flag a repeated household whose persons differ', async () => {
    const plan = buildPlan(dictionary, 'basic_validation', { key })
    const runs = await everywhere(plan, [
      record(1, 1),
      record(1, 2),
      record(2, 1),
      record(2, 2),
    ])

    for (const flags of runs) {
      expect(flags.flag_record_key_duplicate).toEqual([0, 0, 0, 0])
      expect(Object.keys(flags).filter((name) => /dup/i.test(name))).toEqual([
        'flag_record_key_duplicate',
      ])
    }
  })

  it('flags a repeated household and person pair, and not blank keys', async () => {
    const plan = buildPlan(dictionary, 'basic_validation', { key })
    const runs = await everywhere(plan, [
      record(1, 1),
      record(1, 1),
      record(1, 2),
      record(null, 3),
      record(null, 3),
      record(2, null),
      record(2, null),
      record(null, null),
    ])

    for (const flags of runs) {
      expect(flags.flag_record_key_duplicate).toEqual([
        1,
        1,
        0,
        null,
        null,
        null,
        null,
        null,
      ])
      expect(flags.flag_record_key_missing).toEqual([0, 0, 0, 1, 1, 1, 1, 1])
    }
  })

  it('keeps each identifier’s blank check without a key, and checks no duplicates', async () => {
    const plan = buildPlan(dictionary)
    const runs = await everywhere(plan, [
      record(1, 1),
      record(1, 1),
      record(null, 2),
    ])

    for (const flags of runs) {
      expect(flags.flag_household_id_misid).toEqual([0, 0, 1])
      expect(flags.flag_person_id_misid).toEqual([0, 0, 0])
      expect(Object.keys(flags).filter((name) => /dup/i.test(name))).toEqual([])
    }
  })
})

describe('an analyst’s comparison rule', () => {
  it('flags harvested above planted, with codes and blanks not assessed', async () => {
    const plan = buildPlan(dictionary, 'basic_validation', {
      rules: [
        {
          name: 'Harvest above planting',
          condition: 'harvested_area_ha > planted_area_ha',
          reason: 'A plot cannot yield more area than was planted.',
        },
      ],
    })
    const runs = await everywhere(plan, [
      record(1, 1, 2, 3),
      record(1, 2, 2, 2),
      record(1, 3, 2, 1),
      record(1, 4, 999, 3),
      record(1, 5, 2, 999),
      record(1, 6, null, 3),
      record(1, 7, 2, null),
      record(1, 8, null, null),
    ])

    for (const flags of runs) {
      expect(flags.flag_step_rule_r1_consistency).toEqual([
        1,
        0,
        0,
        null,
        null,
        null,
        null,
        null,
      ])
    }
  })
})
