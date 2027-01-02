import { describe, expect, it } from 'vitest'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import {
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type CleaningPlan,
  type CleaningStep,
} from '../../src/core'
import { translateKnownMessage } from '../../src/i18n'
import { buildPlan } from '../exec/harness'
import { joinSpssLines } from './testUtils'

const header =
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern'
const plan = (...rows: string[]) => buildPlan([header, ...rows].join('\n'))

function withStep(
  base: CleaningPlan,
  step: Pick<CleaningStep, 'id' | 'type'> & Partial<CleaningStep>,
): CleaningPlan {
  return {
    ...base,
    steps: [
      {
        ...base.steps[0],
        variables: base.variables.map(({ name }) => name),
        parameters: {},
        ...step,
      },
    ],
  }
}

const render = (input: CleaningPlan, language: 'en' | 'fr' = 'en') =>
  renderScriptsForPlan(input, [...TARGET_LANGUAGES], language)
const scripts = (input: CleaningPlan, language: 'en' | 'fr' = 'en') =>
  Object.values(render(input, language)).map((script) => script!)
const code = (script: string) =>
  script
    .split('\n')
    .filter((line) => !/^\s*(#|\*)/.test(line))
    .join('\n')

describe('a check that would test nothing', () => {
  it.each([
    [
      'text length',
      's,S,string,analysis,,,,,',
      { type: 'range_check', parameters: { checkStringLength: true } },
    ],
    [
      'date limits',
      'd,D,date,analysis,,,,,',
      { type: 'range_check', parameters: { min: '2020-01-01' } },
    ],
    [
      'no condition',
      'v,V,count,analysis,,,,,',
      { type: 'consistency_check', parameters: {} },
    ],
  ] as const)('%s: makes no flag and counts as adaptation', (_, row, step) => {
    const input = withStep(plan(row), { id: 'untested', ...step })

    for (const script of scripts(input)) {
      expect(code(script.content)).not.toContain('flag_')
      expect(script.requiresAdaptation.map((entry) => entry.stepId)).toEqual([
        'untested',
      ])
    }

    const warning = validateCleaningPlan(input).warnings.find((entry) =>
      entry.message.includes('"untested"'),
    )!
    expect(warning.message).toContain('No check was generated.')
    expect(translateKnownMessage('fr', warning.message)).toContain(
      'Aucun contrôle n',
    )
  })
})

describe('script headers', () => {
  it.each([
    ['en', ['1 = breach', 'denominator', 'not missing']],
    ['fr', ['1 = anomalie', 'dénominateur', 'pas manquant']],
  ] as const)('explain how to read the flags (%s)', (language, parts) => {
    const all = scripts(plan('v,V,count,analysis,,,0,9,'), language)

    for (const script of all) {
      for (const part of parts) {
        expect(joinSpssLines(script.content)).toContain(part)
      }
    }
  })
})

describe('a column whose type the dictionary does not give', () => {
  const input = () =>
    withStep(plan('id,Id,identifier,identifier,,,,,'), {
      id: 'dup',
      type: 'duplicate_id_check',
    })

  it('is tested for blanks when the Stata script runs', () => {
    const stata = render(input()).stata14!.content

    expect(stata).toContain('local miss_id "missing(id)"')
    expect(stata).toContain('capture confirm string variable id')
    expect(stata).toContain('local miss_id `"trim(id) == """\'')
    expect(code(stata)).toContain(
      "replace flag_dup_missing_id = 1 if (`miss_id')",
    )
  })

  it('is treated as numeric by SPSS, with a warning', () => {
    const { warnings } = render(input()).spss18!
    const warning = warnings.find((entry) => entry.includes('numeric or text'))!

    expect(warning).toContain('"id"')
    expect(translateKnownMessage('fr', warning)).toContain('numérique')
  })
})

it('does not recode a Stata text variable, which mvdecode rejects', () => {
  const stata = renderScriptsForPlan(
    plan('s,S,string,analysis,,NK,,,'),
    ['stata14'],
    'en',
  ).stata14!.content

  expect(code(stata)).not.toContain('mvdecode s,')
})

it('keeps Stata temporary names within the 31 characters of a local', () => {
  const withKey = buildPlan(
    [
      'variable_name,variable_label,data_type,role',
      'identification_number_household_a,A,identifier,identifier',
      'identification_number_household_b,B,identifier,identifier',
    ].join('\n'),
    'basic_validation',
    {
      key: [
        'identification_number_household_a',
        'identification_number_household_b',
      ],
    },
  )
  const stata = renderScriptsForPlan(withKey, ['stata14'], 'en').stata14!
    .content
  const names = [...stata.matchAll(/^tempvar (.+)$/gm)].flatMap((match) =>
    match[1].split(' '),
  )

  expect(names.length).toBeGreaterThan(0)
  expect(names.filter((name) => name.length > 31)).toEqual([])
})
