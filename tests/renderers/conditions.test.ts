import { describe, expect, it } from 'vitest'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import {
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type CleaningPlan,
} from '../../src/core'
import { translateKnownMessage } from '../../src/i18n'
import { buildPlan } from '../exec/harness'
import { joinSpssLines } from './testUtils'

const dictionary = (condition: string) =>
  [
    'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
    'employed,Employed,nominal,analysis,1=Yes; 2=No,,,,',
    'town,Town,string,analysis,,,,,',
    `hours,Hours,count,analysis,,,0,168,"${condition.replaceAll('"', '""')}"`,
  ].join('\n')

const executableLines = (script: string) =>
  script
    .split('\n')
    .filter((line) => line.trim() && !/^\s*(#|\*)/.test(line))
    .join('\n')

function render(plan: CleaningPlan, language: 'en' | 'fr' = 'en') {
  return Object.values(
    renderScriptsForPlan(plan, [...TARGET_LANGUAGES], language),
  ).map((script) => script!)
}

const hostile = [
  'Ask if respondent is employed',
  '1); system("x")',
  'employed == 1\nsystem("x")',
  'employed == 1 */ system("x") /* ///',
  '"""\nimport os\n"""',
  "employed == 1.\nHOST COMMAND=['x'].",
  'employed == 1 `x\' $y "z',
]

describe('a condition that cannot be executed', () => {
  it.each(hostile)('never reaches executable code: %j', (text) => {
    const plan = buildPlan(dictionary(text))

    for (const script of render(plan)) {
      const code = executableLines(script.content)

      expect(code).not.toContain('flag_hours_skip_pattern')
      expect(code).not.toMatch(/Ask if|system|import os|HOST/)
      expect(script.requiresAdaptation).toHaveLength(1)
      expect(script.content).toContain('Condition text, not executed:')
      expect(script.content).not.toMatch(/\*\/|\/\*|\/\/\/|`x/)
      // The two note lines are whole comments.
      for (const line of script.content.split('\n')) {
        if (/system|Ask if|import os|HOST/.test(line)) {
          expect(line).toMatch(/^\s*(#|\*)/)
        }
      }
    }

    expect(plan.variables[2].skipPatternDependencies?.[0].condition).toBe(
      text.trim(),
    )
  })

  it('warns in the plan and in French', () => {
    const plan = buildPlan(dictionary('Ask if respondent is employed'))
    const [warning] = validateCleaningPlan(plan).warnings

    expect(warning.code).toBe('condition_requires_adaptation')
    expect(translateKnownMessage('fr', warning.message)).toMatch(
      /doit être adaptée : le texte n'est pas une condition/,
    )
    for (const script of render(plan, 'fr')) {
      expect(script.content).toContain('Texte de la condition, non exécuté :')
    }
  })

  it('keeps user text in titles inside comments', () => {
    const plan = buildPlan(dictionary('employed == 1'))
    plan.metadata.title = 'Survey\nsystem("x")'

    for (const script of render(plan)) {
      expect(executableLines(script.content)).not.toContain('system')
    }
  })
})

describe('translations', () => {
  const condition =
    'employed in (1, 2) and not (town == "Dakar" or hours missing)'
  const code = (language: number) =>
    render(buildPlan(dictionary(condition)))[language].content

  // A skip flag needs the condition to be certainly false: each comparison is
  // reversed on present values, and no comparison is negated.
  it('brackets every part with the operators of each language', () => {
    // Order of TARGET_LANGUAGES: spss18, stata14, r, python.
    expect(TARGET_LANGUAGES).toEqual(['spss18', 'stata14', 'r', 'python'])
    expect(joinSpssLines(code(0))).toContain(
      '(((NOT MISSING(employed)) AND (employed <> 1) AND (employed <> 2)) OR (((NOT (RTRIM(town) = "")) AND (town = "Dakar")) OR (MISSING(hours))))',
    )
    expect(code(1)).toContain(
      '(((!missing(employed)) & (employed != 1) & (employed != 2)) | (((!(trim(town) == "")) & (town == "Dakar")) | (missing(hours))))',
    )
    expect(code(2)).toContain(
      '(((!is_blank(data$employed)) & (data$employed != 1) & (data$employed != 2)) | (((!is_blank(data$town)) & (data$town == "Dakar")) | (is_blank(data$hours))))',
    )
    expect(code(3)).toContain(
      '(((~is_blank(data["employed"])) & (data["employed"] != 1) & (data["employed"] != 2)) | (((~is_blank(data["town"])) & (data["town"] == "Dakar")) | (is_blank(data["hours"]))))',
    )
  })
})

describe('other text in a plan', () => {
  it('keeps predictor names that are not variables out of the code', () => {
    const plan = buildPlan(
      dictionary('employed == 1'),
      'analysis_ready_imputation',
    )
    const step = plan.steps.find(({ type }) => type === 'imputation')!
    step.parameters.predictorVariables = ['employed', 'x\nshell INJECTED']

    expect(validateCleaningPlan(plan).errors.map(({ code }) => code)).toContain(
      'missing_step_variable',
    )
    for (const script of render(plan)) {
      expect(script.content).not.toContain('INJECTED')
    }
  })

  it('tests a text variable for missing without MISSING() in SPSS', () => {
    const plan = buildPlan(dictionary('town missing'))

    expect(render(plan)[0].content).toContain('(RTRIM(town) = "")')
    expect(render(plan)[0].content).not.toContain('(MISSING(town)')
  })
})
