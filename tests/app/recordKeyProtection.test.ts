// Variables of the record key are never imputed, by any route.
import { describe, expect, it } from 'vitest'
import {
  buildRuleEngineContext,
  createInitialProjectMetadata,
  importCsvDictionaryText,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import {
  createDecisionState,
  deriveRuleSelection,
  importVariables,
  removeVariableFromState,
  setKeyVariable,
  setRuleDecision,
} from '../../src/app/state/decisions'
import { derivePlan } from '../../src/app/state/project/content'
import type { DecisionState } from '../../src/app/state/workflowTypes'
import {
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type CleaningPlan,
} from '../../src/core'
import { translateBlockedRuleReason } from '../../src/i18n/ruleText'
import { buildPlan } from '../exec/harness'
import { idOf, opened, sampleProject, savedText } from './projectFixture'

const dictionary = [
  'variable_name,variable_label,data_type,role,missing_codes',
  'visit_number,Visit,count,analysis,99',
  'plot_number,Plot,count,analysis,99',
  'yield,Yield,continuous,analysis,999',
].join('\n')

const decisions = () =>
  importVariables(
    createDecisionState(),
    importCsvDictionaryText(dictionary).variables,
  )

const project = {
  ...createInitialProjectMetadata(),
  methodologyPreset: 'analysis_ready_imputation' as const,
}
const identity = {
  projectId: '0b7a4f52-2f55-4b3e-8a0a-1a2b3c4d5e6f',
  createdAt: '2027-01-02T00:00:00.000Z',
  revision: 1,
  contentFingerprint: '0123456789abcdef',
}
const derive = (state: DecisionState) =>
  derivePlan({ project, decisions: state }, identity)
const imputed = (plan: CleaningPlan | undefined) =>
  plan!.steps
    .filter(({ type }) => type === 'imputation')
    .flatMap(({ variables }) => variables)

// An imputation rule that a count variable is offered.
function imputationRuleId() {
  const context = buildRuleEngineContext(project)
  const [item] = deriveRuleSelection({ ...decisions(), context }).items
  const rule = item.recommendedRules.find(
    ({ family }) => family === 'imputation',
  )

  expect(rule).toBeDefined()
  return rule!.id
}

const chosen = () => {
  const state = decisions()
  return setRuleDecision(
    state,
    idOf(state, 'visit_number'),
    imputationRuleId(),
    'selected',
  )
}
const inKey = (state: DecisionState, ...names: string[]) =>
  names.reduce(
    (next, name) => setKeyVariable(next, idOf(next, name), true),
    state,
  )

describe('imputation of record key variables', () => {
  it('is possible while a variable is not in the key', () => {
    expect(imputed(derive(chosen()).plan)).toContain('visit_number')
  })

  it('is blocked for a decision, listed with a reason, and comes back', () => {
    const state = inKey(chosen(), 'visit_number', 'plot_number')
    const { plan, selection } = derive(state)

    expect(imputed(plan)).not.toContain('visit_number')
    expect(imputed(plan)).not.toContain('plot_number')
    const [blocked] = selection.overridesNotInEffect
    expect(blocked.reason.code).toBe('record_key_imputation')
    expect(translateBlockedRuleReason('fr', blocked.reason)).toContain(
      'clé d’identification',
    )

    const out = setKeyVariable(state, idOf(state, 'visit_number'), false)
    expect(imputed(derive(out).plan)).toContain('visit_number')
  })

  it('stays blocked for what is left of an incomplete key', () => {
    const state = removeVariableFromState(
      inKey(chosen(), 'visit_number', 'plot_number'),
      'plot_number',
    )

    expect(imputed(derive(state).plan)).not.toContain('visit_number')
  })

  it('is blocked when the preset alone selects it', () => {
    const plan = buildPlan(dictionary, 'analysis_ready_imputation', {
      key: ['visit_number'],
    })

    expect(imputed(plan)).not.toContain('visit_number')
    expect(imputed(plan)).toContain('yield')
  })

  it('is blocked in a project file edited by hand', () => {
    const base = sampleProject()
    const value = {
      ...base,
      decisions: setKeyVariable(
        base.decisions,
        idOf(base.decisions, 'age'),
        true,
      ),
    }
    const file = JSON.parse(savedText(value)) as {
      overrides: Record<string, Record<string, string>>
    }
    const id = idOf(value.decisions, 'age')
    file.overrides[id] = {
      ...file.overrides[id],
      [imputationRuleId()]: 'selected',
    }
    const result = opened(JSON.stringify(file))

    expect(imputed(derive(result.project.decisions).plan)).not.toContain('age')
  })

  it('is an error in a plan, and no renderer writes it', () => {
    const plan = buildPlan(dictionary, 'analysis_ready_imputation')
    plan.record = { key: ['visit_number'], duplicateCheck: 'deselected' }
    expect(imputed(plan)).toContain('visit_number')

    expect(validateCleaningPlan(plan).errors.map(({ code }) => code)).toContain(
      'record_key_imputation',
    )
    const scripts = renderScriptsForPlan(plan, TARGET_LANGUAGES, 'en')
    TARGET_LANGUAGES.forEach((target) =>
      expect(scripts[target]!.content, target).toContain(
        'Record key variable "visit_number" was excluded from imputation.',
      ),
    )
  })
})
