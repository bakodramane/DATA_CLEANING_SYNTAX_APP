// Scripts made from hostile text run, flag the same records, and hold the
// labels exactly as the dictionary gave them. Stata cannot be run here.
import { describe, expect, it } from 'vitest'
import { hostileTextPlan } from '../renderers/hostileTextPlan'
import { runScript, type Scenario } from './harness'
import { psppInstalled, runPspp } from './pspp'

// SPSS keeps 120 bytes of a value label and 8 of a text missing code.
const LABEL = 'a $x ${y} `m\' `=1\' "q" \'"z // /* c */ ///\nstop("no"). é \\'
const values = { valid: ["a'b $x", 'c "d" `e'], missing: '$\'"`' }
const NAMES = ['id', 'district', 'sex', 'income']

const rows = [
  { id: 1, district: values.valid[0], sex: 1, income: 5 },
  { id: 2, district: values.valid[1], sex: 2, income: null },
  { id: 3, district: 'D09', sex: 1, income: -1 },
  { id: 4, district: values.missing, sex: 2, income: null },
]

// Each label as code points, so that nothing is lost on the way out.
const R_PROBE = `
codes <- function(x) paste(utf8ToInt(enc2utf8(x)), collapse = "-")
for (name in names(data)[names(data) %in% c("district", "sex")]) {
  cat("VAR", name, codes(labelled::var_label(data[[name]])), "\\n")
  held <- labelled::val_labels(data[[name]])
  for (label in names(held)) cat("VALUE", name, codes(label), "\\n")
}
`

const PY_PROBE = `
def codes(text):
    return "-".join(str(ord(c)) for c in text)
for name in ["district", "sex"]:
    print("VAR", name, codes(variable_labels[name]))
    for label in value_labels[name].values():
        print("VALUE", name, codes(label))
`

const scenario = (): Scenario => ({
  plan: hostileTextPlan(LABEL, 'basic_validation', values),
  rows,
  rProbe: R_PROBE,
  pyProbe: PY_PROBE,
})

function labels(output: string) {
  return [...output.matchAll(/^(VAR|VALUE) (\w+) ([\d-]+)/gm)].map(
    ([, kind, name, codes]) =>
      `${kind} ${name} ${String.fromCodePoint(...codes.split('-').map(Number))}`,
  )
}

const expected = (label: string) =>
  ['district', 'sex'].flatMap((name) => [
    `VAR ${name} ${label}`,
    `VALUE ${name} ${label}`,
    `VALUE ${name} ${label}`,
  ])

const flags = {
  flag_district_domain: [0, 0, 1, null],
}

describe('hostile text', () => {
  it('names every column it labels', () => {
    expect(scenario().plan.variables.map(({ name }) => name)).toEqual(NAMES)
  })

  it.each(['r', 'python'] as const)('stays text in %s', async (language) => {
    const result = await runScript(language, scenario())

    expect(result.ok ? '' : result.error).toBe('')
    expect(result.ok && result.flags).toMatchObject(flags)
    expect(result.ok && labels(result.output)).toEqual(expected(LABEL))
  })

  it.skipIf(!psppInstalled)('stays text in PSPP (not SPSS)', async () => {
    const result = await runPspp(scenario())

    expect(result.ok ? '' : result.error).toBe('')
    expect(result).toMatchObject({ ok: true, flags })
    // A command cannot hold a line break.
    expect(result.ok && labels(result.output)).toEqual(
      expected(LABEL.replace('\n', ' ')),
    )
  })
})
