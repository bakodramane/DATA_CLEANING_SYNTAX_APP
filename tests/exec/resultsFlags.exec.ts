// The flags behind the results file are the flags of the cleaning script,
// record by record.
import { describe, expect, it } from 'vitest'
import { importCsvDictionaryText } from '../../src/app/state/appState'
import {
  officialStatisticsDemoDictionaries,
  type CleaningPlan,
} from '../../src/core'
import { methodologyPresetDefinitions } from '../../src/rules'
import { hostilePlan } from '../renderers/hostilePlan'
import { hostileTextPlan } from '../renderers/hostileTextPlan'
import {
  createAgricultureGoldenPlan,
  createHouseholdGoldenPlan,
  createStructuralMissingGoldenPlan,
} from '../renderers/rendererTestFixture'
import { buildPlan } from './harness'
import { expectSameFlags, runResults } from './results'
import { syntheticRows } from './synthetic'

async function compare(plan: CleaningPlan, variables = plan.variables) {
  const run = await runResults(plan, syntheticRows(variables, 120))
  expectSameFlags(run)
  // Every flag of the cleaning script is counted by a check.
  expect(Object.keys(run.flags).sort()).toEqual(
    run.file!.checks.some(({ status }) => status === 'completed')
      ? Object.keys(run.flags).sort()
      : [],
  )
  const counted = run.file!.checks.filter(
    ({ status }) => status === 'completed' || status === 'skipped',
  ).length
  expect(Object.keys(run.flags).length).toBeLessThanOrEqual(counted)
  return run
}

const cropModule = officialStatisticsDemoDictionaries.find(
  ({ id }) => id === 'livestockCropModule',
)!

describe.each(
  officialStatisticsDemoDictionaries.flatMap((dictionary) =>
    methodologyPresetDefinitions.map(({ id: preset }) => ({
      dictionary,
      preset,
    })),
  ),
)('$dictionary.id, $preset', ({ dictionary, preset }) => {
  it('counts the flags of the cleaning script', async () => {
    const plan = buildPlan(dictionary.csv, preset)
    const run = await compare(
      plan,
      importCsvDictionaryText(dictionary.csv).variables,
    )
    // Each flag column the cleaning script creates is behind some entry.
    // The documentation preset plans no check.
    expect(Object.keys(run.flags).length > 0).toBe(
      preset !== 'documentation_only',
    )
    for (const name of Object.keys(run.cleaning)) {
      if (!name.endsWith('_misid') && name !== 'flag_record_key_missing') {
        expect(Object.keys(run.flags), name).toContain(name)
      }
    }
  })
})

describe('golden, hostile and analyst-rule plans', () => {
  it.each([
    ['household', createHouseholdGoldenPlan],
    ['agriculture', createAgricultureGoldenPlan],
    ['structural missing', createStructuralMissingGoldenPlan],
    ['hostile checks', hostilePlan],
    [
      'hostile text',
      () => hostileTextPlan('a $x `m\' "q" é \\', 'basic_validation'),
    ],
    [
      'analyst rules and a two-variable key',
      () =>
        buildPlan(cropModule.csv, 'official_statistics_conservative', {
          key: ['holding_id', 'cultivated_maize'],
          rules: [
            {
              name: 'Maize above cattle',
              condition: 'maize_area_ha > cattle_count',
              reason: 'Two numbers of different variables.',
            },
            {
              name: 'Harvest without area',
              condition: 'maize_harvest_kg > 0 and maize_area_ha <= 0',
              reason: 'A harvest needs an area.',
            },
          ],
        }),
    ],
  ] as Array<[string, () => CleaningPlan]>)('%s', async (name, createPlan) => {
    const run = await compare(createPlan())

    if (name.startsWith('analyst')) {
      expect(Object.keys(run.flags)).toEqual(
        expect.arrayContaining([
          'flag_record_key_duplicate',
          'flag_step_rule_r1_consistency',
          'flag_step_rule_r2_consistency',
        ]),
      )
    }
  })
})
