// The flag rule (docs/semantics.md): 1 is a certain breach, otherwise missing
// (null) when a variable the check needs is missing, otherwise 0. Expected
// values are written here record by record, independently of product code.
import { describe, expect, it } from 'vitest'
import type { CleaningPlan, CleaningStep } from '../../src/core'
import {
  buildPlan,
  runScript,
  type Row,
  type RunResult,
  type Scenario,
} from './harness'
import { psppInstalled, runPspp } from './pspp'

type Flag = 1 | 0 | null
type Expected = Record<string, Flag[]>

const header =
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern'
const plan = (...rows: string[]) => buildPlan([header, ...rows].join('\n'))

const METADATA = ['variable_label', 'value_label', 'missing_value_declaration']

/** Keeps the wizard's declarations and replaces its checks. */
function withChecks(
  base: CleaningPlan,
  checks: Array<Partial<CleaningStep> & Pick<CleaningStep, 'id' | 'type'>>,
): CleaningPlan {
  const template = base.steps[0]

  return {
    ...base,
    steps: [
      ...base.steps.filter(({ type }) => METADATA.includes(type)),
      ...checks.map((check) => ({
        ...template,
        variables: base.variables.map(({ name }) => name),
        parameters: {},
        ...check,
      })),
    ],
  }
}

const runners: Array<[string, (scenario: Scenario) => Promise<RunResult>]> = [
  ['R', (scenario) => runScript('r', scenario)],
  ['Python', (scenario) => runScript('python', scenario)],
  ['PSPP', runPspp],
]

function check(
  title: string,
  scenario: () => Scenario,
  expected: () => Expected,
) {
  describe(title, () => {
    for (const [name, run] of runners) {
      const skipped = name === 'PSPP' && !psppInstalled

      it.skipIf(skipped)(
        skipped ? 'PSPP: NOT RUN, pspp is not installed' : name,
        async () => {
          const result = await run(scenario())

          expect(result.ok ? '' : result.error).toBe('')
          expect(result.ok && result.flags).toEqual(expected())
        },
      )
    }
  })
}

// 3.1 and 3.2: range (two-sided and one-sided) and domain.
{
  const rows: Row[] = [
    { x: 10, low: 5, high: 5, cat: 1, sex: 'M' },
    { x: 101, low: -1, high: 101, cat: 7, sex: 'Q' },
    { x: 999, low: 999, high: 999, cat: 9, sex: 'DK' },
    { x: 50, low: 0, high: 100, cat: 2, sex: 'F' },
    { x: null, low: null, high: null, cat: null, sex: '' },
    { x: -1, low: 2000, high: -2000, cat: 1, sex: '   ' },
  ]

  check(
    'range and domain',
    () => {
      const base = plan(
        'x,X,count,analysis,,999; 50,0,100,',
        'low,Low,continuous,analysis,,999,0,,',
        'high,High,continuous,analysis,,999,,100,',
        'cat,Cat,nominal,analysis,1=a; 2=b,9,,,',
        'sex,Sex,string,analysis,M=Male; F=Female,DK,,,',
      )
      const only = (name: string, min?: number, max?: number) => ({
        id: `r_${name}`,
        type: 'range_check' as const,
        variables: [name],
        parameters: { min, max },
      })

      return {
        plan: withChecks(base, [
          only('x', 0, 100),
          only('low', 0),
          only('high', undefined, 100),
          { id: 'd', type: 'domain_check', variables: ['cat', 'sex'] },
        ]),
        rows,
      }
    },
    () => ({
      flag_x_range: [0, 1, null, null, null, 1],
      flag_low_range: [0, 1, null, 0, null, 0],
      flag_high_range: [0, 1, null, 0, null, 0],
      flag_cat_domain: [0, 1, null, 0, null, 0],
      flag_sex_domain: [0, 1, null, 0, null, null],
    }),
  )
}

// 3.3: structural-missing and skip-pattern rows (U2, U6, U8).
{
  const records: Array<[number | null, number | null, Flag, Flag]> = [
    // src, tgt, skip (applies when src == 1), structural (missing when src == 2)
    [2, null, 0, 0], // routed past, blank
    [1, null, 0, 0], // applies, blank
    [1, 5, 0, 0], // applies, answered
    [2, 5, 1, 1], // routed past, answered
    [2, -7, 0, 0], // routed past, declared code in the target
    [null, 5, null, null], // condition variable blank
    [9, 5, null, null], // condition variable holds a declared code
    [null, null, null, null], // both blank
    [9, -7, null, null], // unknown condition, code in the target
  ]

  check(
    'skip pattern and structural missing',
    () => ({
      plan: withChecks(
        plan(
          'tgt,Target,count,analysis,,-7,,,src == 1',
          'other,Other,count,analysis,,-7,,,',
          'src,Source,nominal,analysis,1=Yes; 2=No,9,,,',
        ),
        [
          {
            id: 'skip',
            type: 'skip_pattern_check',
            variables: ['tgt', 'src'],
          },
          {
            id: 'structural',
            type: 'structural_missing_check',
            variables: ['other', 'src'],
            parameters: { condition: 'src == 2' },
          },
        ],
      ),
      rows: records.map(([src, tgt]) => ({ tgt, other: tgt, src })),
    }),
    () => ({
      flag_tgt_skip_pattern: records.map(([, , skip]) => skip),
      flag_other_structural_missing: records.map(([, , , s]) => s),
    }),
  )
}

// Nested conditions with every input missing in turn, against an evaluator of
// three-valued logic written here.
{
  type Truth = boolean | null
  interface Record_ {
    a: number | null
    b: number | null
    c: number | null
    town: string | null
    t: number | null
  }

  const all = (...parts: Truth[]): Truth =>
    parts.includes(false) ? false : parts.includes(null) ? null : true
  const any = (...parts: Truth[]): Truth =>
    parts.includes(true) ? true : parts.includes(null) ? null : false
  const no = (part: Truth): Truth => (part === null ? null : !part)
  const known = <T>(value: T | null, test: (value: T) => boolean): Truth =>
    value === null ? null : test(value)
  const both = (
    left: number | null,
    right: number | null,
    test: (l: number, r: number) => boolean,
  ): Truth => (left === null || right === null ? null : test(left, right))

  // 9 is the declared code of c; '' and spaces are blank text (U10).
  const number = (value: number | null) => (value === 9 ? null : value)
  const text = (value: string | null) => (value?.trim() ? value : null)

  const cases: Array<{
    text: string
    needed: Array<keyof Record_>
    value: (r: Record_) => Truth
  }> = [
    {
      // The consistency rows of semantics.md, 3.4.
      text: 'a > 0 and b <= 0',
      needed: ['a', 'b'],
      value: (r) =>
        all(
          known(r.a, (a) => a > 0),
          known(r.b, (b) => b <= 0),
        ),
    },
    {
      text: 'a > 0 and not (b <= 0 or c == 1)',
      needed: ['a', 'b', 'c'],
      value: (r) =>
        all(
          known(r.a, (a) => a > 0),
          no(
            any(
              known(r.b, (b) => b <= 0),
              known(r.c, (c) => c === 1),
            ),
          ),
        ),
    },
    {
      text: 'not (a > 0 and (b > 0 or not (c != 3)))',
      needed: ['a', 'b', 'c'],
      value: (r) =>
        no(
          all(
            known(r.a, (a) => a > 0),
            any(
              known(r.b, (b) => b > 0),
              no(known(r.c, (c) => c !== 3)),
            ),
          ),
        ),
    },
    {
      text: 'a in 0..2 or c not in (1, 3)',
      needed: ['a', 'c'],
      value: (r) =>
        any(
          known(r.a, (a) => a >= 0 && a <= 2),
          known(r.c, (c) => c !== 1 && c !== 3),
        ),
    },
    {
      text: 'a > b or town != "x"',
      needed: ['a', 'b', 'town'],
      value: (r) =>
        any(
          both(r.a, r.b, (a, b) => a > b),
          known(r.town, (town) => town !== 'x'),
        ),
    },
    {
      // A variable only tested for missingness is never a reason for missing.
      text: 'c missing or a == -1',
      needed: ['a'],
      value: (r) =>
        any(
          r.c === null,
          known(r.a, (a) => a === -1),
        ),
    },
    {
      text: 'town not missing and not (a missing) and b >= 0',
      needed: ['b'],
      value: (r) =>
        all(
          r.town !== null,
          r.a !== null,
          known(r.b, (b) => b >= 0),
        ),
    },
  ]

  const rows: Row[] = [-1, 2, null].flatMap((a) =>
    [0, 5, null].flatMap((b) =>
      [1, 3, 9, null].flatMap((c) =>
        ['x', 'Dakar', '', '   ', null].map((town, i) => ({
          a,
          b,
          c,
          town,
          t: i % 2 === 0 ? 7 : null,
        })),
      ),
    ),
  )
  const records = rows.map((row): Record_ => {
    const r = row as unknown as Record_
    return { ...r, c: number(r.c), town: text(r.town) }
  })

  const expectedFlags = (
    breach: (r: Record_, value: Truth) => boolean,
    needed: Array<keyof Record_>,
    value: (r: Record_) => Truth,
  ): Flag[] =>
    records.map((r) =>
      breach(r, value(r))
        ? 1
        : needed.some((name) => r[name] === null)
          ? null
          : 0,
    )

  const dictionary = [
    'a,A,continuous,analysis,,,,,',
    'b,B,continuous,analysis,,,,,',
    'c,C,nominal,analysis,1=a; 2=b; 3=c,9,,,',
    'town,Town,string,analysis,,,,,',
    't,T,count,analysis,,,,,',
  ]

  check(
    'nested consistency conditions',
    () => ({
      plan: withChecks(
        plan(...dictionary),
        cases.map(({ text: condition }, i) => ({
          id: `c${i}`,
          type: 'consistency_check',
          parameters: { condition },
        })),
      ),
      rows,
    }),
    () =>
      Object.fromEntries(
        cases.map(({ needed, value }, i) => [
          `flag_c${i}_consistency`,
          expectedFlags((_, truth) => truth === true, needed, value),
        ]),
      ),
  )

  check(
    'nested skip and structural conditions',
    () => {
      const base = plan(...dictionary)
      // One target per step, so that each has its own flag name.
      const targets = cases.flatMap((_, i) => [`s${i}`, `m${i}`])
      base.variables.push(
        ...targets.map((name) => ({ ...base.variables[4], name, label: name })),
      )

      return {
        plan: withChecks(
          base,
          cases.flatMap(({ text: condition }, i) => [
            {
              id: `skip${i}`,
              type: 'skip_pattern_check' as const,
              variables: [`s${i}`],
              parameters: { condition },
            },
            {
              id: `structural${i}`,
              type: 'structural_missing_check' as const,
              variables: [`m${i}`],
              parameters: { condition },
            },
          ]),
        ),
        rows: rows.map((row) => ({
          ...row,
          ...Object.fromEntries(targets.map((name) => [name, row.t])),
        })),
      }
    },
    () =>
      Object.fromEntries(
        cases.flatMap(({ needed, value }, i) => [
          [
            `flag_s${i}_skip_pattern`,
            expectedFlags(
              (r, truth) => r.t !== null && truth === false,
              needed,
              value,
            ),
          ],
          [
            `flag_m${i}_structural_missing`,
            expectedFlags(
              (r, truth) => r.t !== null && truth === true,
              needed,
              value,
            ),
          ],
        ]),
      ),
  )
}

// 3.5: duplicate identifiers (U4, F7), numeric and text.
{
  const records: Array<
    [number | null, number | null, string | null, Flag, Flag, Flag, Flag]
  > = [
    // hh, person, code, composite duplicate, composite missing id,
    // text duplicate, text missing id
    [1, 1, 'A1', 1, 0, 1, 0],
    [1, 1, 'A1', 1, 0, 1, 0],
    [1, 2, 'B2', 0, 0, 0, 0],
    [1, null, '', null, 1, null, 1],
    [1, null, '', null, 1, null, 1],
    [null, 3, '   ', null, 1, null, 1],
    [null, null, '   ', null, 1, null, 1],
    [null, null, null, null, 1, null, 1],
    [2, 1, 'C3', 0, 0, 0, 0],
    [77, 1, 'NK', null, 1, null, 1],
    [77, 1, 'NK', null, 1, null, 1],
  ]

  check(
    'duplicate and missing identifiers',
    () => {
      const base = plan(
        'hh,Household,identifier,identifier,,77,,,',
        'person,Person,identifier,identifier,,,,,',
        'code,Code,string,identifier,,NK,,,',
      )

      return {
        plan: withChecks(base, [
          {
            id: 'pair',
            type: 'duplicate_id_check',
            variables: ['hh', 'person'],
          },
          { id: 'text', type: 'duplicate_id_check', variables: ['code'] },
        ]),
        rows: records.map(([hh, person, code]) => ({ hh, person, code })),
      }
    },
    () => ({
      flag_pair_duplicate_id: records.map((r) => r[3]),
      flag_pair_missing_id: records.map((r) => r[4]),
      flag_text_duplicate_id: records.map((r) => r[5]),
      flag_text_missing_id: records.map((r) => r[6]),
    }),
  )
}

// 3.6: outliers (U5). The limits are computed here with type 7 quartiles.
{
  const quantile = (values: number[], p: number) => {
    const sorted = [...values].sort((x, y) => x - y)
    const h = (sorted.length - 1) * p
    const low = Math.floor(h)
    const high = Math.min(low + 1, sorted.length - 1)
    return sorted[low] + (h - low) * (sorted[high] - sorted[low])
  }
  type Method = 'tukey' | 'mad'
  const expectedFlags = (column: Array<number | null>, method: Method) => {
    const values = column.filter((v): v is number => v !== null && v !== -9)
    const q1 = quantile(values, 0.25)
    const q3 = quantile(values, 0.75)
    const median = quantile(values, 0.5)
    const mad =
      quantile(
        values.map((v) => Math.abs(v - median)),
        0.5,
      ) * 1.4826
    const spread = method === 'tukey' ? q3 - q1 : mad
    const outside = (v: number) =>
      method === 'tukey'
        ? v < q1 - 1.5 * spread || v > q3 + 1.5 * spread
        : Math.abs(v - median) / mad > 3.5

    return column.map(
      (v): Flag =>
        values.length < 20 || spread === 0 || v === null || v === -9
          ? null
          : outside(v)
            ? 1
            : 0,
    )
  }

  const size = 24
  // Values in no particular order, so that restoring the order matters.
  const scattered = (i: number) => 100 + ((i * 7) % 23)
  const columns: Record<string, Array<number | null>> = {
    // 19 and 20 valid values.
    few: Array.from({ length: size }, (_, i) =>
      i < 19 ? (i === 4 ? 900 : scattered(i)) : i === 19 ? -9 : null,
    ),
    enough: Array.from({ length: size }, (_, i) =>
      i < 20 ? (i === 4 ? 900 : scattered(i)) : i === 20 ? -9 : null,
    ),
    constant: Array.from({ length: size }, (_, i) => (i === 3 ? 500 : 7)),
    empty: Array.from({ length: size }, () => null),
    // The 25th percentile differs between the common definitions here.
    skewed: Array.from({ length: size }, (_, i) =>
      i === 7 ? null : i === 11 ? -9 : [1, 2, 4, 8, 16, 32][i % 6] + i,
    ),
  }
  const names = Object.keys(columns)

  check(
    'outliers',
    () => {
      const base = plan(
        ...names.map((name) => `${name},${name},continuous,analysis,,-9,,,`),
      )

      return {
        plan: withChecks(
          base,
          (['tukey', 'mad'] as const).map((method) => ({
            id: method,
            type: 'outlier_flag',
            parameters: { method },
          })),
        ),
        rows: Array.from({ length: size }, (_, i) =>
          Object.fromEntries(names.map((name) => [name, columns[name][i]])),
        ),
      }
    },
    () =>
      Object.fromEntries(
        names.flatMap((name) =>
          (['tukey', 'mad'] as const).map((method) => [
            `flag_${name}_outlier_${method}`,
            expectedFlags(columns[name], method),
          ]),
        ),
      ),
  )
}

// 3.7: missingness indicators (U3) are always 0 or 1.
{
  const rows: Row[] = [
    { n: 1, s: 'a' },
    { n: null, s: '' },
    { n: -9, s: '   ' },
    { n: 0, s: 'NK' },
  ]
  const scenario = (createIndicators: boolean | undefined) => ({
    plan: withChecks(
      plan('n,N,count,analysis,,-9,,,', 's,S,string,analysis,,NK,,,'),
      [
        {
          id: 'missingness',
          type: 'missingness_diagnosis',
          parameters: { createIndicators },
        },
      ],
    ),
    rows,
  })

  check(
    'missingness indicators',
    () => scenario(undefined),
    () => ({ missing_n: [0, 1, 1, 0], missing_s: [0, 1, 1, 1] }),
  )
  check(
    'missingness indicators the plan switches off',
    () => scenario(false),
    () => ({}),
  )
}

it.skipIf(!psppInstalled)(
  'PSPP: leaves only the input variables and the flags',
  async () => {
    const result = await runPspp({
      plan: withChecks(plan('v,V,continuous,analysis,,,,,'), [
        { id: 'o', type: 'outlier_flag', parameters: { method: 'tukey' } },
        { id: 'm', type: 'outlier_flag', parameters: { method: 'mad' } },
        { id: 'd', type: 'duplicate_id_check' },
      ]),
      rows: Array.from({ length: 25 }, (_, i) => ({ v: (i * 7) % 25 })),
    })

    expect(result.ok ? result.columns : result.error).toEqual([
      'v',
      'flag_v_outlier_tukey',
      'flag_v_outlier_mad',
      'flag_d_missing_id',
      'flag_d_duplicate_id',
    ])
  },
)

it.each(runners.filter(([name]) => name !== 'PSPP' || psppInstalled))(
  '%s: says at run time which variable was not assessed',
  async (_, run) => {
    const result = await run({
      plan: withChecks(plan('v,V,continuous,analysis,,,,,'), [
        { id: 'o', type: 'outlier_flag', parameters: { method: 'tukey' } },
      ]),
      rows: Array.from({ length: 19 }, (_, i) => ({ v: i })),
    })

    expect(result.ok ? result.output : result.error).toContain(
      'Outliers of v not assessed',
    )
  },
)

it('Python: the summary counts blank text as missing', async () => {
  const result = await runScript('python', {
    plan: withChecks(
      plan('s,S,string,analysis,,,,,', 'n,N,count,analysis,,,,,'),
      [{ id: 'report', type: 'summary_report' }],
    ),
    rows: ['a', '', '   ', null].map((s) => ({ s, n: 1 })),
  })

  expect(result.ok ? result.output : result.error).toMatch(
    /^s +3\nn +0\ndtype: int64/m,
  )
})
