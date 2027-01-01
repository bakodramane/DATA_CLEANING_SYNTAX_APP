import { describe, expect, it } from 'vitest'
import type { CleaningPlan } from '../../src/core'
import { buildPlan, runScenario, type Row } from './harness'

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
  'a,A,count,analysis,,,,,',
  'b,B,count,analysis,,,,,',
  'c,C,nominal,analysis,1=One; 2=Two; 3=Three,,,,',
  'town,Town,string,analysis,,,,,',
].join('\n')

interface Record_ {
  a: number
  b: number
  c: number
  town: string
}

const towns = ['Dakar', 'Thiès', 'Saint-Louis', 'x']

// Every combination: complete data, so no missing-value treatment is involved.
const rows: Record_[] = [-1, 0, 2, 5].flatMap((a) =>
  [-1, 0, 2, 5].flatMap((b) =>
    [1, 2, 3].map((c, i) => ({ a, b, c, town: towns[(a + b + i + 4) % 4] })),
  ),
)

const cases: Array<[string, (row: Record_) => boolean]> = [
  ['a > 0 && b <= 0', (r) => r.a > 0 && r.b <= 0],
  ['a == 0 || b == 0 || c == 3', (r) => r.a === 0 || r.b === 0 || r.c === 3],
  [
    'a > 0 and not (b <= 0 or c = 1)',
    (r) => r.a > 0 && !(r.b <= 0 || r.c === 1),
  ],
  ['a > 0 or b > 0 and c == 2', (r) => r.a > 0 || (r.b > 0 && r.c === 2)],
  ['(a > 0 or b > 0) and c <> 2', (r) => (r.a > 0 || r.b > 0) && r.c !== 2],
  ['a in 0..2 and c not in (1, 3)', (r) => r.a >= 0 && r.a <= 2 && r.c === 2],
  ['a > b', (r) => r.a > r.b],
  ['!(a < b) & c >= 2', (r) => !(r.a < r.b) && r.c >= 2],
  [
    'town == "Thiès" or town in {"Saint-Louis"}',
    (r) => r.town === 'Thiès' || r.town === 'Saint-Louis',
  ],
  ['town != "x" and a not missing', (r) => r.town !== 'x'],
  ['c missing or a == -1', (r) => r.a === -1],
]

function withConsistencyChecks(): CleaningPlan {
  const plan = buildPlan(dictionary)
  const template = plan.steps[0]

  plan.steps = cases.map(([condition], i) => ({
    ...template,
    id: `case_${i}`,
    type: 'consistency_check',
    variables: ['a', 'b', 'c', 'town'],
    parameters: { condition },
  }))

  return plan
}

describe('translated conditions', () => {
  it('agree with the expected truth table in R and in Python', async () => {
    const results = await runScenario({
      plan: withConsistencyChecks(),
      rows: rows as unknown as Row[],
    })
    const expected = Object.fromEntries(
      cases.map(([, truth], i) => [
        `flag_case_${i}_consistency`,
        rows.map((row) => Number(truth(row))),
      ]),
    )

    for (const result of [results.r, results.python]) {
      expect(result.ok ? result.flags : result.error).toEqual(expected)
    }
  })

  it('run nothing from hostile condition or title text', async () => {
    const plan = withConsistencyChecks()
    const texts = [
      '1); cat("INJECTED"); print("INJECTED")',
      'a == 1\ncat("INJECTED")\nprint("INJECTED")',
      'town == "\\"); cat(\\"INJECTED"',
      'Ask if respondent is employed',
    ]
    plan.steps = plan.steps.slice(0, texts.length)
    plan.steps.forEach((step, i) => {
      step.parameters = { condition: texts[i] }
    })
    plan.metadata.title = 'x\ncat("INJECTED")\nprint("INJECTED")'

    const results = await runScenario({
      plan,
      rows: rows as unknown as Row[],
    })

    for (const result of [results.r, results.python]) {
      expect(result).toMatchObject({ ok: true, flags: {} })
      expect(result.ok && result.output).not.toContain('INJECTED')
    }
  })

  // N3: with `src` undeclared, its code 9 counts as a real answer of 5 or more.
  it('read a variable listed later only after its codes are declared', async () => {
    const plan = buildPlan(
      [
        'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
        'tgt,Target,count,analysis,,,,,not (src >= 5)',
        'src,Source,nominal,analysis,1=Yes; 2=No,9=Not stated,,,',
      ].join('\n'),
    )
    const results = await runScenario({
      plan,
      rows: [
        { tgt: 5, src: 1 },
        { tgt: 5, src: 7 },
        { tgt: 5, src: 9 },
      ],
    })

    for (const result of [results.r, results.python]) {
      const flags = result.ok ? result.flags.flag_tgt_skip_pattern : []

      expect(flags.slice(0, 2)).toEqual([0, 1])
      // Read undeclared, the code would give 1. How an unknown answer is
      // flagged otherwise differs until the three-valued rule (F6).
      expect(flags[2]).not.toBe(1)
    }
  })
})
