import { describe, expect, it } from 'vitest'
import {
  buildRuleEngineContext,
  createInitialProjectMetadata,
} from '../../src/app/state/appState'
import {
  editNotice,
  translateLostReason,
  translateReviewNote,
  workAtRisk,
} from '../../src/app/state/changes'
import {
  correctVariableInState,
  countDecisions,
  createDecisionState,
  discardDecisions,
  importVariables,
  removeVariableFromState,
  saveVariableInState,
  setRuleDecision,
} from '../../src/app/state/decisions'
import {
  createManualVariableFormValues,
  emptyManualVariableForm,
  type ManualVariableFormValues,
} from '../../src/app/state/manualEntry'
import type { DecisionState } from '../../src/app/state/workflowTypes'
import { dictionaries } from '../../src/i18n'

const context = buildRuleEngineContext(createInitialProjectMetadata())
const TUKEY = 'outlier_tukey_flag'

function add(
  state: DecisionState,
  values: Partial<ManualVariableFormValues>,
): DecisionState {
  return saveVariableInState(state, { ...emptyManualVariableForm, ...values })
    .state
}

const imported = () =>
  importVariables(createDecisionState(), [
    { name: 'age', label: 'Age', type: 'count', role: 'analysis' },
    {
      name: 'late',
      label: 'Late',
      type: 'count',
      role: 'analysis',
      skipPatternDependencies: [{ sourceVariable: 'm', condition: 'm > 0' }],
    },
  ])

const notice = (before: DecisionState, after: DecisionState) =>
  editNotice({ ...before, context }, { ...after, context })

describe('edit notice', () => {
  it('is absent when nothing changed, also after a plain rename', () => {
    const state = setRuleDecision(
      add(imported(), { name: 'x', label: 'X', type: 'count' }),
      'v3',
      TUKEY,
      'selected',
    )
    const renamed = saveVariableInState(
      state,
      {
        ...createManualVariableFormValues(state.variables[2].variable),
        name: 'y',
      },
      'x',
    ).state

    expect(notice(state, state)).toBeUndefined()
    expect(notice(state, renamed)).toBeUndefined()
  })

  it('counts the rules of an added variable', () => {
    const result = notice(
      imported(),
      add(imported(), { name: 'm', type: 'count' }),
    )

    expect(result?.gainedCount).toBeGreaterThan(0)
    expect(result?.lost).toEqual([])
  })

  it('reports a lost rule with its reason, and a decision only once', () => {
    const before = setRuleDecision(imported(), 'v1', TUKEY, 'selected')
    const after = correctVariableInState(before, 'age', { type: 'nominal' })
    const result = notice(before, after)!

    expect(result.notInEffect.map(({ rule }) => rule.id)).toEqual([TUKEY])
    const lost = result.lost.find(({ rule }) => rule.id === TUKEY)!
    expect(translateLostReason('en', lost.reason)).toContain(
      'not meaningful for nominal',
    )
    expect(translateLostReason('fr', lost.reason)).toContain('Tukey')

    // Already without effect: not reported again by the next edit.
    const later = correctVariableInState(after, 'late', { type: 'continuous' })
    expect(notice(after, later)?.notInEffect ?? []).toEqual([])
  })

  it('reports conditions broken by a removal, in both languages', () => {
    const before = add(imported(), { name: 'm', type: 'count' })
    const after = removeVariableFromState(before, 'm')
    const [note] = notice(before, after)!.notes

    expect(note.variableName).toBe('late')
    expect(translateReviewNote('en', note)).toContain('"m" is not in the plan')
    expect(translateReviewNote('fr', note)).toContain('dans le plan')
    expect(translateLostReason('fr', { code: 'variable_removed' })).toBe(
      'La variable a été supprimée.',
    )
  })
})

describe('work at risk', () => {
  it('is nothing for an untouched import', () => {
    expect(workAtRisk(createDecisionState())).toBeUndefined()
    expect(workAtRisk(imported())).toBeUndefined()
  })

  it('counts decisions, manual variables and corrections', () => {
    let state = add(imported(), { name: 'm', type: 'count' })
    state = setRuleDecision(state, 'v1', TUKEY, 'selected')
    state = correctVariableInState(state, 'age', { type: 'continuous' })

    expect(workAtRisk(state)).toEqual({
      recordKey: 0,
      comparisonRules: 0,
      decisions: 1,
      manualVariables: 1,
      corrections: 1,
    })
    expect(countDecisions(discardDecisions(state))).toBe(0)

    // A correction that was reverted loses nothing.
    const reverted = correctVariableInState(state, 'age', { type: 'count' })
    expect(workAtRisk(reverted)?.corrections).toBe(0)
  })
})

it('has every new interface string in English and French', () => {
  const prefixes =
    /^(decision|notInEffect|table|value|change|preview|replace|import)\./
  const keys = (language: 'en' | 'fr') =>
    Object.keys(dictionaries[language])
      .filter((key) => prefixes.test(key))
      .sort()

  expect(keys('en').length).toBeGreaterThan(40)
  expect(keys('fr')).toEqual(keys('en'))
})
