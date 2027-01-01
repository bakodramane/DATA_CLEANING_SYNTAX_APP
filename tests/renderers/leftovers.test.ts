import { describe, expect, it } from 'vitest'
import { wrapSpssSyntax } from '../../src/renderers/spss/wrapLines'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import {
  TARGET_LANGUAGES,
  type CleaningPlan,
  type CleaningStep,
} from '../../src/core'
import { translateKnownMessage } from '../../src/i18n'
import { buildPlan } from '../exec/harness'

const header =
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern'
const plan = (...rows: string[]) => buildPlan([header, ...rows].join('\n'))

function withSteps(
  base: CleaningPlan,
  steps: Array<Pick<CleaningStep, 'id' | 'type'> & Partial<CleaningStep>>,
): CleaningPlan {
  return {
    ...base,
    steps: steps.map((step) => ({
      ...base.steps[0],
      variables: base.variables.map(({ name }) => name),
      parameters: {},
      ...step,
    })),
  }
}

const script = (
  input: CleaningPlan,
  language: (typeof TARGET_LANGUAGES)[number],
  ui: 'en' | 'fr' = 'en',
) => renderScriptsForPlan(input, [language], ui)[language]!

const codes = (count: number) =>
  Array.from({ length: count }, (_, i) => `C${i + 1}`)

describe('Stata inlist limits', () => {
  it.each([
    ['text', 'string', codes(12), 10],
    ['number', 'nominal', Array.from({ length: 300 }, (_, i) => i + 1), 250],
  ] as const)('splits long %s lists', (_, type, values, limit) => {
    const labels = values.map((value) => `${value}=L${value}`).join('; ')
    const input = withSteps(plan(`v,V,${type},analysis,${labels},,,,`), [
      { id: 'd', type: 'domain_check' },
    ])
    const content = script(input, 'stata14').content
    const calls = [...content.matchAll(/inlist\(([^)]*)\)/g)].map((match) =>
      match[1].split(', '),
    )

    expect(calls.length).toBeGreaterThan(1)
    expect(Math.max(...calls.map((call) => call.length))).toBeLessThanOrEqual(
      limit,
    )
    expect(calls.flatMap((call) => call.slice(1))).toHaveLength(values.length)
    expect(content).toMatch(/!\(inlist\(v, [^)]*\) \| inlist\(v, /)
  })
})

describe('Stata text missing codes', () => {
  it('blanks them, as R and Python recode them', () => {
    const input = plan('s,S,string,analysis,,NK,,,')
    const content = script(input, 'stata14').content

    expect(content).toContain(
      'capture confirm string variable s\nif _rc == 0 {\n    replace s = "" if inlist(s, "NK")\n}',
    )
    expect(content).not.toContain('mvdecode')
  })
})

describe('Stata imputation', () => {
  const input = () =>
    withSteps(
      plan(
        'a,A,continuous,analysis,,,,,',
        'b,B,nominal,analysis,1=x; 2=y,,,,',
        'c,C,count,analysis,,,0,9,',
      ),
      [
        {
          id: 'one',
          type: 'imputation',
          variables: ['a'],
          parameters: { method: 'mice_pmm' },
        },
        {
          id: 'two',
          type: 'imputation',
          variables: ['b'],
          parameters: { method: 'multinomial_mice' },
        },
        { id: 'r', type: 'range_check', variables: ['c'] },
      ],
    )

  it('runs once, after every other step', () => {
    const content = script(input(), 'stata14').content
    const count = (pattern: RegExp) => content.match(pattern)?.length ?? 0

    expect(count(/^mi set /gm)).toBe(1)
    expect(count(/^mi impute /gm)).toBe(1)
    expect(count(/^mi register imputed /gm)).toBe(1)
    expect(content).toContain('mi register imputed a b\n')
    expect(content).toContain('mi register regular c\n')
    expect(content).toContain(
      'mi impute chained (pmm, knn(5)) a (mlogit) b = c, add(20) rseed(12345)',
    )
    expect(content.indexOf('mi set')).toBeGreaterThan(
      content.indexOf('flag_c_range = 1'),
    )
  })
})

describe('an imputation method that is not implemented', () => {
  const input = () =>
    withSteps(plan('a,A,continuous,analysis,,,,,', 'c,C,count,analysis,,,,,'), [
      {
        id: 'h',
        type: 'imputation',
        variables: ['a'],
        parameters: { method: 'hot_deck' },
      },
    ])

  it.each([
    ['spss18', 'MULTIPLE IMPUTATION'],
    ['stata14', 'mi impute chained'],
    ['r', 'mice'],
    ['python', 'IterativeImputer'],
  ] as const)('%s says what is run instead', (language, run) => {
    const rendered = script(input(), language)
    const warning = rendered.warnings.find((entry) =>
      entry.includes('hot_deck'),
    )!

    expect(warning).toContain('is not implemented')
    expect(warning).toContain(run)
    expect(rendered.content).toContain('hot_deck')
    expect(translateKnownMessage('fr', warning)).toContain('n’est pas')
  })
})

it('does not call IterativeImputer experimental', () => {
  const input = withSteps(plan('a,A,continuous,analysis,,,,,'), [
    { id: 'i', type: 'imputation' },
  ])

  for (const language of ['en', 'fr'] as const) {
    const rendered = script(input, 'python', language)

    expect(rendered.content).not.toMatch(/is experimental|est expérimental/)
    expect(rendered.warnings.join(' ')).not.toContain('experimental')
  }
})

describe('SPSS line length', () => {
  const long = 'Libellé très détaillé de la variable, répété. '.repeat(8)
  const input = () => {
    const base = plan(
      `first_rather_long_variable_name,${'"' + long + '"'},count,analysis,,,0,9,`,
      'second_rather_long_variable_name,B,count,analysis,,,0,9,',
      `third,${'"' + long + '"'},nominal,analysis,${codes(60)
        .map((_, i) => `${i + 1}=${i}`)
        .join('; ')},,,,`,
    )
    base.metadata.assumptions = [long]

    return withSteps(base, [
      { id: 'labels', type: 'variable_label' },
      { id: 'values', type: 'value_label', variables: ['third'] },
      { id: 'd', type: 'domain_check', variables: ['third'] },
      {
        id: 'c',
        type: 'consistency_check',
        parameters: {
          condition: Array.from(
            { length: 8 },
            () =>
              'first_rather_long_variable_name > second_rather_long_variable_name',
          ).join(' or '),
        },
      },
      { id: 'o', type: 'outlier_flag', variables: ['third'] },
    ])
  }

  it.each(['en', 'fr'] as const)('keeps lines short (%s)', (language) => {
    const lines = script(input(), 'spss18', language).content.split('\n')
    const bytes = (line: string) => new TextEncoder().encode(line).length

    expect(lines.filter((line) => bytes(line) > 120)).toEqual([])

    let inComment = false

    for (const line of lines) {
      if (line.startsWith('*')) {
        // Every comment line is a whole comment.
        expect(line).toMatch(/^\* .*[.!?]$/)
        inComment = true
      } else {
        inComment = false
        // No string is broken across lines.
        expect((line.match(/"/g)?.length ?? 0) % 2, line).toBe(0)
      }
    }

    expect(inComment).toBe(false)
  })
})

it('SPSS wrapping keeps a quoted quotation mark', () => {
  const line = `GET DATA /QUALIFIER='"' /VARIABLES=${'name F8.0 '.repeat(20)}.`
  const wrapped = wrapSpssSyntax(line)

  expect(wrapped.replace(/\n {2}/g, ' ')).toBe(line)
})

describe('Stata and text values', () => {
  const render = (rows: string[], preset?: 'analysis_ready_imputation') => {
    const plan = buildPlan([header, ...rows].join('\n'), preset)
    return renderScriptsForPlan(plan, ['stata14']).stata14!
  }
  const code = (content: string) =>
    content
      .split('\n')
      .filter((line) => !line.startsWith('*'))
      .join('\n')

  it.each([
    'district,D,string,analysis,D01=North; D02=South,,,,',
    'district,D,nominal,analysis,D01=North; D02=South,,,,',
    'district,D,string,analysis,1=North; 2=South,,,,',
  ])('attaches no value label to text: %s', (row) => {
    const script = render([row])

    expect(code(script.content)).not.toMatch(/label (define|values)/)
    expect(script.content).toMatch(/^\*.*district.*North.*South/m)
    const warning = script.warnings.find((w) => w.includes('value labels'))!
    expect(translateKnownMessage('fr', warning)).toContain('étiquettes')
  })

  it('labels the integer and extended values of a mixed list', () => {
    const { content } = render([
      'v,V,nominal,analysis,1=One; .a=Refused; X=Other; 1.5=Half,,,,',
    ])

    expect(content).toContain(
      'capture confirm numeric variable v\nif _rc == 0 {\n    label values v v_lbl\n}',
    )
    expect(content).toContain(
      'label define v_lbl 1 "One" .a "Refused", replace',
    )
    expect(content).toMatch(/^\*.*X = Other.*1\.5 = Half/m)
  })

  it('looks up the type when the dictionary does not give it', () => {
    const { content } = render(['d,D,date,analysis,1=Unknown,,,,'])

    expect(content).toContain(
      'capture confirm numeric variable d\nif _rc == 0 {\n    label values d d_lbl\n}',
    )
  })

  it('keeps numeric labels as they were', () => {
    const { content } = render(['s,S,nominal,analysis,1=Yes; 2=No,,,,'])

    expect(content).toContain(
      'label define s_lbl 1 "Yes" 2 "No", replace\nlabel values s s_lbl\n',
    )
  })

  it('compares a text variable with text in the domain check', () => {
    const { content } = render([
      'district,D,string,analysis,1=North; 2=South,,,,',
    ])

    expect(content).toContain('!inlist(district, "1", "2")')
  })

  it('gives mi no text variable', () => {
    const script = render(
      [
        'sex,Sex,nominal,analysis,M=Male; F=Female,,,,',
        'arm,Arm,binary,analysis,1=A; 2=B,,,,',
        'income,Income,continuous,analysis,,,0,,',
      ],
      'analysis_ready_imputation',
    )
    const mi = script.content
      .split('\n')
      .filter((line) => line.startsWith('mi '))

    expect(mi.join('\n')).toContain('income')
    expect(mi.join('\n')).not.toMatch(/\bsex\b/)
  })
})
