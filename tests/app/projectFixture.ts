// A project with imported and manual variables, corrections, decisions, a
// removed decision and a French interface. Synthetic.
import {
  createInitialProjectMetadata,
  importCsvDictionaryText,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import {
  correctVariableInState,
  createDecisionState,
  importVariables,
  removeVariableFromState,
  saveVariableInState,
  setRuleDecision,
} from '../../src/app/state/decisions'
import { emptyManualVariableForm } from '../../src/app/state/manualEntry'
import {
  contentFingerprint,
  derivePlan,
} from '../../src/app/state/project/content'
import {
  appendHistory,
  emptyHistory,
} from '../../src/app/state/project/history'
import {
  openProject,
  saveProject,
  type OpenOptions,
  type SavedProject,
} from '../../src/app/state/project/projectFile'
import type { DecisionState } from '../../src/app/state/workflowTypes'
import { TARGET_LANGUAGES, validateCleaningPlan } from '../../src/core'

export const BUILD = '0.9.0 (abcdef0, 2027-01-02)'
export const options: OpenOptions = {
  build: BUILD,
  language: 'en',
  newProjectId: '0b7a4f52-2f55-4b3e-8a0a-1a2b3c4d5e6f',
}

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern,zone',
  'household_id,Identifiant du ménage,identifier,identifier,,,,,,A',
  'employed,Employé,nominal,analysis,1=Oui; 2=Non,9,,,,B',
  'hours_worked,Heures travaillées,count,analysis,,,0,80,employed == 1,C',
  'final_weight,Poids,weight,weight,,,0,,,D',
  'region,Région,nominal,stratum,1=Nord; 2=Sud,,,,,E',
  'cluster,Grappe,nominal,psu,,,,,,F',
  'age,Âge,count,analysis,,,0,120,,G',
].join('\n')

export function idOf(state: DecisionState, name: string): string {
  return state.variables.find(({ variable }) => variable.name === name)!.id
}

export function sampleDecisions(): DecisionState {
  let state = importVariables(
    createDecisionState(),
    importCsvDictionaryText(dictionary, 'synthetic.csv').variables,
  )
  state = saveVariableInState(state, {
    ...emptyManualVariableForm,
    name: 'visits',
    label: 'Visites',
    type: 'count',
    validMin: '0',
  }).state
  state = saveVariableInState(state, {
    ...emptyManualVariableForm,
    name: 'gone',
    type: 'count',
  }).state
  state = setRuleDecision(
    state,
    idOf(state, 'gone'),
    'outlier_tukey_flag',
    'selected',
  )
  state = removeVariableFromState(state, 'gone')
  state = correctVariableInState(state, 'employed', { type: 'binary' })
  state = setRuleDecision(
    state,
    idOf(state, 'household_id'),
    'duplicate_identifier_check',
    'deselected',
  )
  return setRuleDecision(
    state,
    idOf(state, 'age'),
    'outlier_mad_flag',
    'selected',
  )
}

export function sampleProject(): SavedProject {
  return {
    projectId: '3f1c2a90-5b7d-4c21-9a6e-0d5b8f4e2c11',
    revision: 7,
    createdAt: '2027-01-02T09:00:00.000Z',
    language: 'fr',
    project: {
      ...createInitialProjectMetadata(),
      surveyName: 'Enquête synthétique',
      countryOrOrganisation: 'Nulle part, Institut',
      surveyYear: '2027',
      notes: 'Première ligne\nDeuxième ligne',
      methodologyPreset: 'analysis_ready_imputation',
    },
    decisions: sampleDecisions(),
    importWarnings: [
      {
        code: 'unmapped_column',
        severity: 'warning',
        message: 'Column "zone" was not mapped.',
        columnName: 'zone',
      },
    ],
    history: appendHistory(emptyHistory(), {
      at: '2027-01-02T09:01:00.000Z',
      revision: 2,
      code: 'metadata_imported',
      params: { source: 'synthetic.csv', count: 7 },
    }),
  }
}

export function savedText(project = sampleProject()): string {
  const result = saveProject(project, BUILD)

  if (!result.ok) {
    throw new Error(JSON.stringify(result.reasons))
  }

  return result.content
}

export function opened(input: string | Uint8Array, extra = options) {
  const result = openProject(input, extra)

  if (!result.ok) {
    throw new Error(JSON.stringify(result.reasons))
  }

  return result
}

export function outputs(project: SavedProject) {
  const { plan, selection } = derivePlan(project, {
    projectId: project.projectId,
    createdAt: project.createdAt,
    revision: project.revision,
    contentFingerprint: contentFingerprint(project),
  })
  const scripts =
    plan && validateCleaningPlan(plan).valid
      ? renderScriptsForPlan(
          plan,
          [...TARGET_LANGUAGES],
          project.language,
          BUILD,
        )
      : {}

  return { plan, selection, scripts }
}
