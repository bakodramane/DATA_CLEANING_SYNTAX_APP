import { describe, expect, it } from 'vitest'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import {
  officialStatisticsDemoDictionaries,
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type CleaningPlan,
} from '../../src/core'
import { methodologyPresetDefinitions } from '../../src/rules'
import { buildPlan } from '../exec/harness'
import { createdNames, headerNames, type ScriptLanguage } from './scriptNames'

const header =
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern'
const dictionary = (...rows: string[]) => [header, ...rows].join('\n')

function render(plan: CleaningPlan, language: 'en' | 'fr' = 'en') {
  return renderScriptsForPlan(plan, [...TARGET_LANGUAGES], language)
}

const FLAG = /^(flag|missing)_/

/** The checks every plan must pass, in all four languages. */
function expectSoundNames(plan: CleaningPlan) {
  const variables = plan.variables.map(({ name }) => name)
  const flagsByLanguage: string[][] = []

  for (const [language, script] of Object.entries(render(plan))) {
    const created = createdNames(
      language as ScriptLanguage,
      script!.content,
      variables,
    )
    const lower = [...variables, ...created].map((name) => name.toLowerCase())

    expect(created.filter((name) => name.length > 32)).toEqual([])
    // Created names clash with nothing; dictionary names are the user's.
    expect(
      created.filter(
        (name) => lower.filter((n) => n === name.toLowerCase()).length > 1,
      ),
    ).toEqual([])
    expect(headerNames(script!.content).sort()).toEqual([...created].sort())
    flagsByLanguage.push(created.filter((name) => FLAG.test(name)))
  }

  // A flag has the same name in every language that creates it.
  const all = new Set(flagsByLanguage.flat().map((name) => name.toLowerCase()))
  const [spss, stata, r, python] = flagsByLanguage
  expect([...r].sort()).toEqual(
    [...python].filter((name) => r.includes(name)).sort(),
  )
  for (const names of [spss, stata, r]) {
    for (const name of names) {
      expect(python.concat(spss)).toContain(name)
    }
  }

  return all
}

describe('output names', () => {
  it.each(
    officialStatisticsDemoDictionaries.flatMap((demo) =>
      methodologyPresetDefinitions.map(
        ({ id }) => [demo.id, id, demo] as const,
      ),
    ),
  )('%s, %s', (_id, preset, demo) => {
    expectSoundNames(buildPlan(demo.csv, preset))
  })

  it('keeps long identifiers apart', () => {
    const plan = buildPlan(
      dictionary(
        'identification_number_household_a,A,identifier,identifier,,,,,',
        'identification_number_household_b,B,identifier,identifier,,,,,',
        'a_very_long_variable_name_for_income_one,One,continuous,analysis,,,0,9,',
        'a_very_long_variable_name_for_income_two,Two,continuous,analysis,,,0,9,',
      ),
      'analysis_ready_imputation',
      {
        key: [
          'identification_number_household_a',
          'identification_number_household_b',
        ],
      },
    )
    const flags = expectSoundNames(plan)

    // One duplicate check, on the key; each identifier keeps its blank check.
    expect([...flags].filter((n) => n.includes('_dup'))).toEqual([
      'flag_record_key_duplicate',
    ])
    expect([...flags].filter((n) => n.includes('_misid'))).toHaveLength(2)
    expect(flags).toContain('flag_record_key_missing')
  })

  it('keeps two hand-made consistency checks apart', () => {
    const plan = buildPlan(dictionary('age,Age,count,analysis,,,,,'))
    plan.steps = ['one', 'two'].map((suffix) => ({
      ...plan.steps[0],
      id: `hand_made_consistency_of_household_composition_${suffix}`,
      type: 'consistency_check' as const,
      variables: ['age'],
      parameters: { condition: 'age > 1' },
    }))

    expect(expectSoundNames(plan).size).toBe(2)
  })

  it('does not write over a data variable', () => {
    const plan = buildPlan(
      dictionary(
        'age,Age,count,analysis,,,0,120,',
        'flag_age_range,Old flag,count,analysis,,,,,',
        'missing_age,Old indicator,count,analysis,,,,,',
      ),
      'analysis_ready_imputation',
    )
    // The preset switches indicators off; this test needs one.
    plan.steps.find(
      ({ type }) => type === 'missingness_diagnosis',
    )!.parameters.createIndicators = true
    const flags = expectSoundNames(plan)

    expect(flags).toContain('flag_age_range_2')
    expect(flags).toContain('missing_age_2')
  })

  // Plan validation rejects such names; a renderer given them stays safe.
  it('separates outputs of variables that differ only in case', () => {
    const plan = buildPlan(dictionary('Age,Age,count,analysis,,,0,120,'))
    const range = plan.steps.find(({ type }) => type === 'range_check')!
    plan.variables.push({ ...plan.variables[0], name: 'age' })
    plan.steps.push({ ...range, id: 'lower_case', variables: ['age'] })

    expect(validateCleaningPlan(plan).valid).toBe(false)
    expect(expectSoundNames(plan)).toContain('flag_age_range_2')
  })

  it('lists name, step and source, and the limit of the check, in French', () => {
    const plan = buildPlan(dictionary('age,Age,count,analysis,,,0,120,'))
    const english = render(plan).r!.content
    const french = render(plan, 'fr').r!.content

    expect(english).toContain(
      '# - flag_age_range: step_age_range_check_from_metadata; age',
    )
    expect(english).toContain('not in the dictionary cannot be checked')
    expect(french).toContain('absentes du dictionnaire')
  })
})

describe('an invalid plan', () => {
  it('still renders when a step names a variable that is not there', () => {
    const plan = buildPlan(dictionary('age,Age,count,analysis,,,,,age > 1'))
    const step = plan.steps.find(({ type }) => type === 'skip_pattern_check')!
    step.variables.unshift('gone')
    step.parameters.condition = 'age > 1'

    expect(render(plan).r!.content).toContain('flag_age_skip_pattern')
  })
})

describe('one range check per variable (U11)', () => {
  const age = dictionary('age,Age,count,analysis,,,15,120,')
  const limits = (csv: string) =>
    buildPlan(csv)
      .steps.filter(({ type }) => type === 'range_check')
      .map(({ parameters }) => [parameters.min, parameters.max])

  it('uses dictionary limits, and 0 only without a minimum', () => {
    expect(limits(age)).toEqual([[15, 120]])
    expect(limits(dictionary('age,Age,count,analysis,,,,120,'))).toEqual([
      [0, 120],
    ])
    expect(limits(dictionary('age,Age,count,analysis,,,,,'))).toEqual([
      [0, undefined],
    ])
  })

  it('keeps both breaches of a hand-made plan with two range steps', () => {
    const plan = buildPlan(age)
    const range = plan.steps.find(({ type }) => type === 'range_check')!
    plan.steps.push({
      ...range,
      id: 'second',
      parameters: { min: 0, max: 120 },
    })
    const flags = expectSoundNames(plan)

    expect(flags).toContain('flag_age_range')
    expect(flags).toContain('flag_age_range_2')
  })
})

describe('more than three missing codes in SPSS (N4)', () => {
  const spss = (row: string) =>
    render(buildPlan(dictionary(row))).spss18!.content

  it.each([
    ['v,V,count,analysis,,96; 97,,,', 'MISSING VALUES v (96, 97).'],
    ['v,V,count,analysis,,96; 97; 98; 99,,,', 'MISSING VALUES v (96 THRU 99).'],
    [
      'v,V,nominal,analysis,1=a,-9; 96; 97; 98; 99,,,',
      'MISSING VALUES v (96 THRU 99, -9).',
    ],
    ['v,V,count,analysis,,6; 7; 8; 99,,,', 'MISSING VALUES v (6 THRU 8, 99).'],
    [
      'v,V,count,analysis,,-9; -8; 98; 99,,,',
      'RECODE v (-9, -8, 98, 99=SYSMIS).',
    ],
    [
      'v,V,continuous,analysis,,96; 97; 98; 99,,,',
      'RECODE v (96, 97, 98, 99=SYSMIS).',
    ],
    [
      'v,V,string,analysis,,DK; NA; RF; XX,,,',
      'RECODE v ("DK", "NA", "RF", "XX"="").',
    ],
  ])('%s', (row, command) => {
    expect(spss(row)).toContain(command)
    expect(spss(row).match(/^(MISSING VALUES|RECODE) v/gm)).toHaveLength(1)
  })

  it('says that the reason is lost, in both languages', () => {
    const plan = buildPlan(
      dictionary('v,V,continuous,analysis,,96; 97; 98; 99,,,'),
    )

    expect(render(plan).spss18!.content).toContain('reason for missingness')
    expect(render(plan, 'fr').spss18!.content).toContain(
      'raison de la non-réponse',
    )
  })
})

describe('variable names a language cannot take', () => {
  const plan = () =>
    buildPlan(
      dictionary(
        'if,If,count,analysis,,99,0,9,',
        'TRUE,True,count,analysis,,,0,9,',
        '_all,All,count,analysis,,,0,9,',
        'and,And,count,analysis,,,0,9,',
        'a_name_that_is_far_too_long_for_stata,Long,count,analysis,,,0,9,',
      ),
    )

  it('quotes them in R', () => {
    const script = render(plan()).r!.content

    expect(script).toContain('data$`if`')
    expect(script).toContain('`TRUE` < 0')
    expect(script).toContain('`_all` < 0')
  })

  it('warns for Stata and SPSS, in the script and the plan', () => {
    const scripts = render(plan())
    const warned = (content: string) =>
      [...content.matchAll(/Variable name "(\w+)" is reserved or invalid/g)]
        .map((match) => match[1])
        .sort()

    expect(warned(scripts.stata14!.content)).toEqual([
      '_all',
      'a_name_that_is_far_too_long_for_stata',
      'if',
    ])
    expect(warned(scripts.spss18!.content)).toEqual(['_all', 'and'])
    expect(
      validateCleaningPlan(plan()).warnings.map(({ message }) => message),
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining('"and" is reserved or invalid in SPSS'),
        expect.stringContaining('"if" is reserved or invalid in Stata'),
      ]),
    )
  })
})
