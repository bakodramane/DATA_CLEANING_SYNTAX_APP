import { describe, expect, it } from 'vitest'
import {
  missingnessVariables,
  parseCondition,
  stepsRequiringAdaptation,
} from '../../src/core'
import { buildPlan } from '../exec/harness'

const dictionary = (condition: string) =>
  [
    'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
    'src,Source,nominal,analysis,1=Yes; 2=No,9=Not stated,,,',
    'age,Age,count,analysis,,-99=Refused,0,120,',
    'town,Town,string,analysis,,,,,',
    `tgt,Target,count,analysis,,,,,"${condition.replaceAll('"', '""')}"`,
  ].join('\n')

const reasons = (condition: string) =>
  stepsRequiringAdaptation(buildPlan(dictionary(condition))).map(
    ({ problem }) => problem.code,
  )

describe('condition parser', () => {
  it.each([
    'src == 1',
    'src = 1',
    'src <> 1',
    'src != 1',
    'age >= 6 && age <= 24',
    '(age >= 6) & (age <= 24)',
    'src == 1 or src == 2',
    'src == 1 || src == 2 | age > 3 and age < 9',
    'age in 1..4',
    'age not in 1..4',
    'src in (1, 2)',
    'src in c(1, 2)',
    'town in {"A", \'B\'}',
    'src missing',
    'src not missing',
    'src is not missing',
    'missing(src)',
    '!missing(src)',
    'not (src == 1)',
    'town == "Saint-Louis"',
    'age > src',
  ])('accepts %s', (text) => {
    expect(parseCondition(text)).toBeDefined()
  })

  it.each([
    'Ask if respondent is employed',
    'src == 1 only',
    'src == 1.',
    'src',
    '!src == 1',
    'not src == 1',
    '1 < age < 5',
    '5 < age',
    'age in 4..1',
    'src in ()',
    'src == 1 &&',
    '(src == 1',
    '1); system("x")',
    'src == 1); system("x"',
    'src == 1; drop _all',
    'src == "unterminated',
    `${'('.repeat(5000)}src == 1${')'.repeat(5000)}`,
  ])('rejects the whole of %s', (text) => {
    expect(parseCondition(text)).toBeUndefined()
  })

  it('gives "and" precedence over "or"', () => {
    expect(parseCondition('a == 1 or b == 2 and c == 3')).toMatchObject({
      op: 'or',
      args: [{ op: 'compare' }, { op: 'and' }],
    })
  })

  it('does not count a variable used only in a missing test', () => {
    const condition = parseCondition('a > b and not (c missing)')!

    expect(missingnessVariables(condition)).toEqual(['a', 'b'])
  })
})

describe('conditions that cannot be executed', () => {
  it.each([
    ['Ask if respondent is employed', 'unparsed'],
    ['unknown == 1', 'unknown_variable'],
    ['Src == 1', 'unknown_variable'],
    ['src == "Yes"', 'type_mismatch'],
    ['town == 1', 'type_mismatch'],
    ['town > "A"', 'type_mismatch'],
    ['age > town', 'type_mismatch'],
    ['src == 9', 'declared_missing_code'],
    ['src in (1, 9)', 'declared_missing_code'],
    ['age >= -99', 'declared_missing_code'],
    ['age in -100..4', 'declared_missing_code'],
    ['town == "a$b"', 'unsafe_text'],
  ])('%s: %s', (text, code) => {
    expect(reasons(text)).toEqual([code])
  })

  it('leaves a supported condition alone', () => {
    expect(reasons('src == 1 and town != "A" and age in 15..64')).toEqual([])
  })

  it('does not choose between two different conditions', () => {
    const plan = buildPlan(dictionary('src == 1'))
    const target = plan.variables.find(({ name }) => name === 'tgt')!
    target.skipPatternDependencies!.push({
      sourceVariable: 'src',
      condition: 'src == 2',
    })

    expect(stepsRequiringAdaptation(plan)[0].problem.code).toBe(
      'several_conditions',
    )
  })

  it('treats a condition parameter that is not text as not executable', () => {
    const plan = buildPlan(dictionary('src == 1'))
    plan.steps.find(
      ({ type }) => type === 'skip_pattern_check',
    )!.parameters.condition = { op: 'compare' }

    expect(stepsRequiringAdaptation(plan)[0].problem.code).toBe('unparsed')
  })
})
