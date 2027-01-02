// What each script checks: one entry per check of the plan, recorded by the
// renderer, and matching the lines that are really in the script.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import {
  officialStatisticsDemoDictionaries,
  officialStatisticsExamplePlans,
  TARGET_LANGUAGES,
  type CleaningPlan,
  type CleaningStep,
  type SurveyVariable,
  type TargetLanguage,
} from '../../src/core'
import { countChecks, plannedChecks } from '../../src/renderers/coverage'
import { methodologyPresetDefinitions } from '../../src/rules'
import { buildPlan } from '../exec/harness'
import {
  createAgricultureGoldenPlan,
  createHouseholdGoldenPlan,
  createRendererTestPlan,
  createStructuralMissingGoldenPlan,
} from './rendererTestFixture'
import { joinSpssLines } from './testUtils'

const FLAG_LINES: Record<TargetLanguage, RegExp> = {
  spss18: /^NUMERIC (flag_\w+) /,
  stata14: /^generate byte (flag_\w+) =/,
  r: /^ {4}(flag_\w+) = /,
  python: /^data\["(flag_\w+)"\] = /,
}

function createdFlags(language: TargetLanguage, script: string): string[] {
  const lines = language === 'spss18' ? joinSpssLines(script) : script
  return lines
    .split('\n')
    .flatMap((line) => FLAG_LINES[language].exec(line)?.[1] ?? [])
}

function expectHonest(plan: CleaningPlan) {
  const scripts = renderScriptsForPlan(plan, [...TARGET_LANGUAGES])
  const total = plannedChecks(plan).length

  for (const language of TARGET_LANGUAGES) {
    const script = scripts[language]!
    const { checks } = script.coverage
    const counts = countChecks(checks)

    expect(counts.total).toBe(total)
    expect(
      counts.executable + counts.requires_adaptation + counts.unavailable,
    ).toBe(total)
    expect(
      checks.filter(({ reason }) => reason?.code === 'not_written'),
    ).toEqual([])
    checks.forEach((check) => {
      // Lines are kept for a variable that has to be renamed first.
      expect(check.flags.length > 0).toBe(
        check.status === 'executable' || check.reason?.code === 'rename_first',
      )
      expect(Boolean(check.reason)).toBe(check.status !== 'executable')
    })

    // Every executable entry has its lines, and no flag is without an entry.
    expect(
      [...new Set(createdFlags(language, script.content))].sort(),
      language,
    ).toEqual([...new Set(checks.flatMap(({ flags }) => flags))].sort())

    // The header states the same counts as the entries.
    const text = joinSpssLines(script.content)
    for (const line of [
      `Checks in the Cleaning Plan: ${total}.`,
      `With executable lines: ${counts.executable}.`,
      `Requiring adaptation (not ready to run): ${counts.requires_adaptation}.`,
    ]) {
      expect(text).toContain(line)
    }
    expect(text).toContain('The app has not run it and has read no data.')
  }

  return scripts
}

function variable(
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

function step(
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

function hostilePlan(): CleaningPlan {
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

describe('coverage of the checks', () => {
  it('matches the scripts for every demo and preset', () => {
    for (const { csv } of officialStatisticsDemoDictionaries) {
      for (const { id } of methodologyPresetDefinitions) {
        expectHonest(buildPlan(csv, id))
      }
    }
  })

  it('matches the scripts for the example, golden and v0.9.0 plans', () => {
    const old = JSON.parse(
      readFileSync(
        join(process.cwd(), 'tests', 'fixtures', 'cleaning-plan-v0.9.0.json'),
        'utf8',
      ),
    ) as CleaningPlan

    ;[
      ...officialStatisticsExamplePlans.map((example) => example.createPlan()),
      createHouseholdGoldenPlan(),
      createAgricultureGoldenPlan(),
      createStructuralMissingGoldenPlan(),
      createRendererTestPlan(),
      old,
    ].forEach(expectHonest)
  })

  it('says why each check of a hostile plan is not executable', () => {
    const scripts = expectHonest(hostilePlan())
    const reasons = (language: TargetLanguage) =>
      Object.fromEntries(
        scripts[language]!.coverage.checks.map((check) => [
          `${check.stepId}/${check.variables.join(',')}`,
          check.reason ? `${check.status}:${check.reason.code}` : check.status,
        ]),
      )

    for (const language of TARGET_LANGUAGES) {
      expect(reasons(language)).toMatchObject({
        'r_none/age': 'requires_adaptation:no_limits',
        'r_date/visit': 'requires_adaptation:limits_not_numeric',
        'r_missing_variable/ghost': 'requires_adaptation:unknown_variable',
        'd_none/sex': 'requires_adaptation:no_allowed_values',
        'o_nominal/sex': 'unavailable:outlier_type',
        'o_planned/age': 'requires_adaptation:unsupported_method',
        's_two/age': 'executable',
        's_none/age': 'requires_adaptation:no_condition',
        'k_text/age': 'requires_adaptation:unparsed',
        'c_none/age': 'requires_adaptation:no_condition',
        'u_none/': 'requires_adaptation:no_identifier',
        'u_ok/hh': 'executable',
      })
    }
  })

  it('counts a routing step once, for the variable it flags', () => {
    expect(
      plannedChecks(hostilePlan()).filter(({ stepId }) => stepId === 's_two'),
    ).toHaveLength(1)
  })

  it('names the variables SPSS or Stata cannot hold', () => {
    const scripts = expectHonest(hostilePlan())

    expect(scripts.stata14!.coverage.unusableNames).toContain('int')
    expect(scripts.r!.coverage.unusableNames).toEqual([])
  })

  it('does not count as executable a check the software would stop on', () => {
    const plan: CleaningPlan = {
      ...createHouseholdGoldenPlan(),
      // "int" is reserved in Stata, "to" in SPSS; AGE is age to SPSS.
      variables: ['int', 'to', 'age', 'AGE', 'x'].map((name) =>
        variable(name, { validRange: { min: 0 } }),
      ),
      steps: [
        step('range', 'range_check', ['int', 'to', 'age', 'AGE', 'x']),
        step('skip', 'skip_pattern_check', ['x'], { condition: 'int > 0' }),
        step('consistency', 'consistency_check', ['x'], {
          condition: 'x > to',
        }),
        step('dup', 'duplicate_id_check', ['x', 'int']),
        step('note', 'range_check', ['int'], { checkStringLength: true }),
      ],
    }
    const scripts = expectHonest(plan)
    const renamed = (language: TargetLanguage) =>
      scripts[language]!.coverage.checks.flatMap((check) =>
        check.reason?.code === 'rename_first'
          ? [
              `${check.stepId}/${check.variables.join(',')}=${check.reason.variable}`,
            ]
          : [],
      )

    expect(renamed('stata14')).toEqual([
      'range/int=int',
      'skip/x=int',
      'dup/x,int=int',
    ])
    expect(renamed('spss18')).toEqual([
      'range/to=to',
      'range/age=age',
      'range/AGE=AGE',
      'consistency/x=to',
    ])
    expect(renamed('r')).toEqual([])
    expect(renamed('python')).toEqual([])
    // The note-only check keeps its own reason.
    expect(scripts.stata14!.coverage.checks.at(-1)!.reason?.code).toBe(
      'length_not_tested',
    )
    expect(scripts.stata14!.content).toContain('flag_int_range')
    expect(scripts.stata14!.warnings.join()).toContain('"int" is reserved')
  })

  it('lists the other steps apart, never as checks', () => {
    const scripts = renderScriptsForPlan(createStructuralMissingGoldenPlan(), [
      ...TARGET_LANGUAGES,
    ])

    for (const language of TARGET_LANGUAGES) {
      const { checks, otherSteps } = scripts[language]!.coverage
      const status = (type: string) =>
        otherSteps.find((entry) => entry.stepType === type)?.status

      expect(status('imputation')).toBe('example')
      expect(status('audit_log')).toBe('comment_only')
      expect(checks.map(({ stepType }) => stepType)).not.toContain('imputation')
    }
  })
})
