// Value labels with character codes, attached to text columns.
import { describe, expect, it } from 'vitest'
import { buildPlan, EXEC_LANGUAGES, runScript } from './harness'
import { psppInstalled, runPspp } from './pspp'

const plan = () =>
  buildPlan(
    [
      'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
      'district,District,string,analysis,D01=North; D02=South,NK,,,',
      'sex,Sex,nominal,analysis,M=Male; F=Female,,,,',
    ].join('\n'),
  )
const rows = [
  { district: 'D01', sex: 'M' },
  { district: 'D09', sex: 'F' },
  { district: 'NK', sex: 'X' },
]
const flags = {
  flag_district_domain: [0, 1, null],
  flag_sex_domain: [0, 0, 1],
}

describe('text value labels', () => {
  it.each(EXEC_LANGUAGES)('run in %s', async (language) => {
    const result = await runScript(language, {
      plan: plan(),
      rows,
      rProbe:
        'print(labelled::val_labels(data$district)); print(labelled::val_labels(data$sex))',
    })

    expect(result.ok ? '' : result.error).toBe('')
    expect(result.ok && result.flags).toMatchObject(flags)

    if (language === 'r') {
      expect(result.ok && result.output).toMatch(/North\s+South/)
      expect(result.ok && result.output).toMatch(/Male\s+Female/)
    }
  })

  it.skipIf(!psppInstalled)('run in PSPP (not SPSS)', async () => {
    const result = await runPspp({ plan: plan(), rows })

    expect(result).toMatchObject({ ok: true, flags })
  })
})

// Labels with line breaks and quotes, as a dictionary or a project file may
// hold them, stay inside their strings.
describe('labels with line breaks', () => {
  it.each(EXEC_LANGUAGES)('run in %s', async (language) => {
    const hostile = plan()
    const text = 'a\nb\r\nc\u2028d"; stop("e") \\'
    hostile.variables.forEach((variable) => {
      variable.label = text
      variable.valueLabels?.forEach((label) => (label.label += text))
    })
    const result = await runScript(language, { plan: hostile, rows })

    expect(result.ok ? '' : result.error).toBe('')
    expect(result.ok && result.flags).toMatchObject(flags)
  })
})
