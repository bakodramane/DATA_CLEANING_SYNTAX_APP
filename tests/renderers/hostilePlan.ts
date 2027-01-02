// A synthetic plan with a check of every kind that cannot be executed.
import type { CleaningPlan, CleaningStep, SurveyVariable } from '../../src/core'
import { createHouseholdGoldenPlan } from './rendererTestFixture'

export function variable(
  name: string,
  overrides: Partial<SurveyVariable> = {},
): SurveyVariable {
  return {
    name,
    label: name,
    type: 'continuous',
    role: 'analysis',
    ...overrides,
  } as SurveyVariable
}

export function step(
  id: string,
  type: CleaningStep['type'],
  variables: string[],
  parameters: Record<string, unknown> = {},
): CleaningStep {
  return {
    ...createHouseholdGoldenPlan().steps[0],
    id,
    type,
    variables,
    parameters,
  }
}

export function hostilePlan(): CleaningPlan {
  const long = 'a_very_long_variable_name_for_wages_and_income'
  return {
    ...createHouseholdGoldenPlan(),
    variables: [
      variable(long, { validRange: { min: 0 } }),
      variable(`${long}_2`, { validRange: { min: 0 } }),
      variable('age'),
      variable('sex', { type: 'nominal' }),
      variable('visit', { type: 'date' }),
      variable('int', { validRange: { min: 0 } }),
      variable('hh', { type: 'identifier', role: 'identifier' }),
    ],
    steps: [
      step('r_long', 'range_check', [long, `${long}_2`, 'int']),
      step('r_none', 'range_check', ['age']),
      step('r_date', 'range_check', ['visit'], { min: '2020-01-01' }),
      step('r_missing_variable', 'range_check', ['ghost'], { min: 1 }),
      step('d_none', 'domain_check', ['sex']),
      step('o_nominal', 'outlier_flag', ['sex'], { method: 'tukey' }),
      step('o_planned', 'outlier_flag', ['age'], {
        method: 'adjusted_boxplot',
      }),
      step('o_mad', 'outlier_flag', [long], { method: 'mad' }),
      step('s_two', 'structural_missing_check', ['age', long], {
        condition: 'sex == 1',
      }),
      step('s_none', 'structural_missing_check', ['age']),
      step('k_text', 'skip_pattern_check', ['age'], {
        condition: 'Ask if respondent is employed',
      }),
      step('c_none', 'consistency_check', ['age']),
      step('c_ok', 'consistency_check', ['age', long], {
        condition: `age > ${long}`,
      }),
      step('u_none', 'duplicate_id_check', []),
      step('u_ok', 'duplicate_id_check', ['hh']),
      step('u_again', 'duplicate_id_check', ['hh']),
    ],
  }
}
