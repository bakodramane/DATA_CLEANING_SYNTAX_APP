// A synthetic plan that carries one text everywhere a dictionary or a project
// file can put text. Used by the script tests and the execution tests.
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDefaultSelectedRuleIds,
  createInitialProjectMetadata,
  importCsvDictionaryText,
} from '../../src/app/state/appState'
import type { CleaningPlan } from '../../src/core'
import type { MethodologyPresetId } from '../../src/rules'

export function hostileTextPlan(
  text: string,
  preset: MethodologyPresetId,
  /** The codes of the text column, whose values the script compares. */
  values = { valid: [`D01${text}`, `D02${text}`], missing: text },
): CleaningPlan {
  const project = {
    ...createInitialProjectMetadata(),
    surveyName: text.replace(/[\r\n\u2028]/g, ' '),
    notes: text,
    methodologyPreset: preset,
  }
  const { variables } = importCsvDictionaryText(
    [
      'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
      'id,Id,identifier,identifier,,,,,',
      'district,District,string,analysis,D01=North; D02=South,NK,,,',
      'sex,Sex,nominal,analysis,1=Male; 2=Female,9,,,',
      'income,Income,continuous,analysis,,,0,,sex == 1',
    ].join('\n'),
  )
  const [, district, , income] = variables

  variables.forEach((variable) => {
    variable.label = text
    variable.userNotes = text
    variable.valueLabels?.forEach((label) => (label.label = text))
    variable.declaredMissingCodes?.forEach((code) => (code.label = text))
  })
  district.valueLabels!.forEach(
    (label, index) => (label.value = values.valid[index]),
  )
  district.declaredMissingCodes![0].value = values.missing
  income.label = text.includes('$') ? 'Income in $' : text
  income.skipPatternDependencies = [
    { sourceVariable: 'sex', condition: 'sex == 1', description: text },
  ]
  const context = buildRuleEngineContext(project)

  return createCleaningPlanFromSelectedRules(
    project,
    variables,
    createDefaultSelectedRuleIds(variables, context),
    context,
  )
}
