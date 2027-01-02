import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createDownloadArtifacts } from '../../src/app/state/appState'
import { validateCleaningPlan } from '../../src/core'
import {
  BUILD,
  idOf,
  opened,
  options,
  outputs,
  sampleProject,
  savedText,
} from './projectFixture'

const v090 = readFileSync('tests/fixtures/cleaning-plan-v0.9.0.json', 'utf8')
const codes = (notices: Array<{ code: string }>) => [
  ...new Set(notices.map(({ code }) => code)),
]
const UNRECOVERABLE = [
  'converted_from_plan',
  'plan_targets_unknown',
  'plan_language_unknown',
  'plan_details_unknown',
  'plan_decision_origin_unknown',
  'plan_import_warnings_unknown',
  'plan_imported_values_unknown',
  'plan_removed_variables_unknown',
  'plan_history_unknown',
]

function exported(project = sampleProject()) {
  const { plan } = outputs(project)

  return createDownloadArtifacts(
    project.project,
    [],
    plan,
    validateCleaningPlan(plan!),
    {},
    project.language,
    undefined,
    BUILD,
  )[0].content
}

describe('opening a plan exported by v0.9.0', () => {
  const result = opened(v090)
  const plan = JSON.parse(v090)

  it('makes a project and says what could not be recovered', () => {
    expect(result.source).toBe('plan')
    expect(codes(result.notices)).toEqual([
      ...UNRECOVERABLE,
      'plan_record_unknown',
      'app_build_differs',
    ])
    expect(result.project).toMatchObject({
      projectId: options.newProjectId,
      revision: 1,
      createdAt: plan.metadata.createdAt,
      project: {
        surveyName: plan.metadata.title,
        methodologyPreset: 'validation_outlier_review',
      },
    })
    expect(
      result.project.decisions.variables.map(({ variable }) => variable),
    ).toEqual(plan.variables)
  })

  it('can be saved and opened again', () => {
    expect(opened(savedText(result.project)).project).toEqual(
      JSON.parse(JSON.stringify(result.project)),
    )
  })

  it('records differences from the preset as decisions', () => {
    const edited = JSON.parse(v090)
    const dropped = edited.steps.find(
      (step: { type: string }) => step.type === 'duplicate_id_check',
    )
    edited.steps = edited.steps.filter((step: unknown) => step !== dropped)
    const changed = opened(JSON.stringify(edited))

    expect(changed.notices).toContainEqual({
      code: 'plan_decision_inferred',
      params: {
        variable: dropped.variables[0],
        ruleId: dropped.parameters.ruleId,
        decision: 'deselected',
      },
    })
    expect(
      outputs(changed.project).plan!.steps.map(({ id }) => id),
    ).not.toContain(dropped.id)
  })

  it('lists steps that no rule gives, and settings that differ', () => {
    const edited = JSON.parse(v090)
    const range = edited.steps.find(
      (step: { type: string }) => step.type === 'range_check',
    )
    range.parameters.max = 70
    edited.steps.push({ ...range, id: 'step_by_hand', parameters: {} })
    edited.steps.push({
      ...range,
      id: 'step_retired',
      parameters: { ruleId: 'retired_rule' },
    })
    edited.metadata.assumptions.push('Added by hand.')
    const changed = opened(JSON.stringify(edited))
    const about = (code: string) =>
      changed.notices
        .filter((notice) => notice.code === code)
        .map((notice) => notice.params?.stepId)

    expect(about('plan_step_not_restored')).toEqual([
      'step_by_hand',
      'step_retired',
    ])
    expect(about('plan_step_differs')).toEqual([range.id])
    expect(codes(changed.notices)).toContain('plan_assumptions_differ')
    expect(codes(changed.notices)).toContain('unknown_rule_decision')
  })

  it('says when the preset is not recorded', () => {
    const edited = JSON.parse(v090)
    edited.metadata.assumptions = []

    expect(opened(JSON.stringify(edited)).notices).toContainEqual({
      code: 'plan_preset_unknown',
      params: { used: 'basic_validation' },
    })
  })

  it('refuses a plan that is not in the published form', () => {
    const edited = JSON.parse(v090)
    edited.variables[0].role = 'boss'

    expect(() => opened(JSON.stringify(edited))).toThrow('invalid_structure')
  })

  it('does not let a recorded step beat a protection', () => {
    const edited = JSON.parse(v090)
    edited.steps.push({
      ...edited.steps[0],
      id: 'step_household_id_impute_hot_deck_donor',
      type: 'imputation',
      variables: ['household_id'],
      parameters: { ruleId: 'impute_hot_deck_donor' },
    })
    const changed = opened(JSON.stringify(edited))

    expect(
      outputs(changed.project).plan!.steps.map(({ type }) => type),
    ).not.toContain('imputation')
    expect(changed.notices).toContainEqual({
      code: 'plan_step_not_restored',
      params: { stepId: 'step_household_id_impute_hot_deck_donor' },
    })
  })
})

describe('opening a plan exported by this version', () => {
  const original = sampleProject()
  const result = opened(exported(original))

  it('restores every step, and the project notes', () => {
    expect(codes(result.notices)).toEqual([
      ...UNRECOVERABLE,
      'plan_decision_inferred',
      // The project had chosen no key.
      'plan_deselected_rules_unknown',
      'plan_record_unknown',
    ])
    expect(outputs(result.project).plan!.steps).toEqual(
      outputs(original).plan!.steps,
    )
    expect(result.project.project.notes).toBe(original.project.notes)
  })

  it('finds the decisions that changed the selection', () => {
    const id = idOf(result.project.decisions, 'household_id')

    expect(result.project.decisions.overrides[id]).toEqual({
      duplicate_identifier_check: 'deselected',
    })
  })
})
