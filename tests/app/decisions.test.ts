import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDefaultSelectedRuleIds,
  createInitialProjectMetadata,
  importCsvDictionaryText,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import {
  compareSelections,
  correctVariableInState,
  createDecisionState,
  deriveRuleSelection,
  importVariables,
  plainVariables,
  removeVariableFromState,
  saveVariableInState,
  setRuleDecision,
} from '../../src/app/state/decisions'
import {
  createManualVariableFormValues,
  emptyManualVariableForm,
  type ManualVariableFormValues,
} from '../../src/app/state/manualEntry'
import type {
  DecisionState,
  RuleDecision,
} from '../../src/app/state/workflowTypes'
import {
  officialStatisticsDemoDictionaries,
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type SurveyVariable,
} from '../../src/core'
import { translateBlockedRuleReason } from '../../src/i18n'
import {
  loadDefaultRules,
  METHODOLOGY_PRESETS,
  type MethodologyPresetId,
  type RuleEngineContext,
} from '../../src/rules'

const DUPLICATE = 'duplicate_identifier_check'
const TUKEY = 'outlier_tukey_flag'
const HOT_DECK = 'impute_hot_deck_donor'
const SKIP = 'skip_pattern_check'

const project = (preset: MethodologyPresetId = 'basic_validation') => ({
  ...createInitialProjectMetadata(),
  methodologyPreset: preset,
})
const contextFor = (preset?: MethodologyPresetId) =>
  buildRuleEngineContext(project(preset))

const form = (
  values: Partial<ManualVariableFormValues>,
): ManualVariableFormValues => ({ ...emptyManualVariableForm, ...values })

function save(
  state: DecisionState,
  values: Partial<ManualVariableFormValues>,
  editingName?: string,
): DecisionState {
  const variable = plainVariables(state).find(
    ({ name }) => name === editingName,
  )
  const saved = saveVariableInState(
    state,
    {
      ...(variable ? createManualVariableFormValues(variable) : form({})),
      ...values,
    },
    editingName,
  )

  expect(saved.result.messages).toEqual([])
  return saved.state
}

const idOf = (state: DecisionState, name: string) =>
  state.variables.find(({ variable }) => variable.name === name)!.id

const decide = (
  state: DecisionState,
  name: string,
  ruleId: string,
  decision: RuleDecision | undefined,
) => setRuleDecision(state, idOf(state, name), ruleId, decision)

const select = (state: DecisionState, preset?: MethodologyPresetId) =>
  deriveRuleSelection({ ...state, context: contextFor(preset) })

const selected = (
  state: DecisionState,
  name: string,
  preset?: MethodologyPresetId,
) => select(state, preset).selectedByName[name]

function baseState(): DecisionState {
  let state = createDecisionState()
  state = save(state, { name: 'a', type: 'identifier', role: 'identifier' })
  state = save(state, {
    name: 'b',
    type: 'count',
    validMin: '0',
    validMax: '9',
  })
  return state
}

describe('analyst decisions', () => {
  it('stay when another variable is edited, added or removed', () => {
    let state = decide(baseState(), 'a', DUPLICATE, 'deselected')

    state = correctVariableInState(state, 'b', { type: 'continuous' })
    state = save(state, { label: 'Edited' }, 'b')
    state = save(state, { name: 'c', type: 'count' })
    state = removeVariableFromState(state, 'c')

    expect(selected(state, 'a')).not.toContain(DUPLICATE)
    expect(state.overrides).toEqual({ v1: { [DUPLICATE]: 'deselected' } })
  })

  it('survive a rename, including a swap of names', () => {
    let state = decide(baseState(), 'a', DUPLICATE, 'deselected')
    state = decide(state, 'b', TUKEY, 'selected')
    state = save(state, { name: 'a2' }, 'a')

    expect(idOf(state, 'a2')).toBe('v1')
    expect(selected(state, 'a2')).not.toContain(DUPLICATE)

    state = removeVariableFromState(state, 'b')
    state = save(state, { name: 'b' }, 'a2')

    expect(idOf(state, 'b')).toBe('v1')
    expect(state.overrides).toEqual({ v1: { [DUPLICATE]: 'deselected' } })
    expect(selected(state, 'b')).not.toContain(DUPLICATE)
  })

  it('that no longer apply are blocked, explained and listed', () => {
    let state = decide(baseState(), 'b', TUKEY, 'selected')
    const edited = correctVariableInState(state, 'b', { type: 'nominal' })
    const { items, overridesNotInEffect } = select(edited)
    const item = items.find(({ variable }) => variable.name === 'b')!

    expect(item.selectedRuleIds).not.toContain(TUKEY)
    expect(item.blockedRules.map(({ rule }) => rule.id)).toContain(TUKEY)
    expect(overridesNotInEffect).toMatchObject([
      {
        variableId: 'v2',
        variableName: 'b',
        rule: { id: TUKEY },
        decision: 'selected',
        reason: { code: 'invalid_outlier_variable_type' },
      },
    ])
    expect(
      translateBlockedRuleReason('fr', overridesNotInEffect[0].reason),
    ).not.toBe(overridesNotInEffect[0].reason.reason)

    // Reversing the change brings the decision back into effect.
    state = correctVariableInState(edited, 'b', { type: 'count' })
    expect(selected(state, 'b')).toContain(TUKEY)
    expect(select(state).overridesNotInEffect).toEqual([])
  })

  it('report missing metadata, type and role as the reason', () => {
    let state = decide(
      baseState(),
      'b',
      'range_check_from_metadata',
      'selected',
    )
    state = decide(state, 'b', DUPLICATE, 'selected')
    state = decide(state, 'b', 'string_blank_check', 'deselected')
    state = save(state, { validMin: '', validMax: '' }, 'b')

    const reasons = Object.fromEntries(
      select(state).overridesNotInEffect.map(({ rule, reason }) => [
        rule.id,
        reason.code,
      ]),
    )

    expect(reasons.range_check_from_metadata).toBe('missing_required_metadata')
    expect(Object.values(reasons)).toContain('variable_type_not_applicable')
    for (const { reason } of select(state).overridesNotInEffect) {
      expect(translateBlockedRuleReason('fr', reason)).not.toBe(reason.reason)
    }
  })

  it('have three states, and an explicit default outlives a preset', () => {
    let state = baseState()
    const range = 'range_check_from_metadata'

    expect(selected(state, 'b')).toContain(range)
    expect(selected(state, 'b', 'documentation_only')).not.toContain(range)

    state = decide(state, 'b', range, 'selected')
    expect(state.overrides.v2).toEqual({ [range]: 'selected' })
    expect(selected(state, 'b', 'documentation_only')).toContain(range)
    expect(
      select(state, 'documentation_only').items[1].recommendedRules.map(
        ({ id }) => id,
      ),
    ).toContain(range)

    state = decide(state, 'b', range, 'deselected')
    expect(selected(state, 'b')).not.toContain(range)

    state = decide(state, 'b', range, undefined)
    expect(state.overrides).toEqual({})
    expect(selected(state, 'b')).toContain(range)
  })

  it('of a removed variable are listed and not inherited by its name', () => {
    let state = decide(baseState(), 'a', DUPLICATE, 'deselected')
    state = removeVariableFromState(state, 'a')

    expect(state.overrides).toEqual({})
    expect(state.removed).toEqual([
      {
        variableId: 'v1',
        variableName: 'a',
        ruleId: DUPLICATE,
        decision: 'deselected',
      },
    ])

    state = save(state, { name: 'a', type: 'identifier', role: 'identifier' })
    expect(idOf(state, 'a')).toBe('v3')
    expect(selected(state, 'a')).toContain(DUPLICATE)
  })

  it('start afresh on import, with IDs that are never reused', () => {
    let state = decide(baseState(), 'a', DUPLICATE, 'deselected')
    state = importVariables(state, plainVariables(state))

    expect(state.overrides).toEqual({})
    expect(state.removed).toEqual([])
    expect(state.variables.map(({ id }) => id)).toEqual(['v3', 'v4'])
  })
})

describe('comparison of two states', () => {
  it('reports a default rule that an edit makes unavailable', () => {
    const before = baseState()
    const after = correctVariableInState(before, 'b', { type: 'nominal' })
    const context = contextFor('validation_outlier_review')
    const result = compareSelections(
      { ...before, context },
      { ...after, context },
    )

    expect(result.lost).toContainEqual(
      expect.objectContaining({
        variableName: 'b',
        rule: expect.objectContaining({ id: TUKEY }),
        reason: expect.objectContaining({
          code: 'unavailable',
          block: expect.objectContaining({
            code: 'invalid_outlier_variable_type',
          }),
        }),
      }),
    )
    expect(result.lost.every(({ variableName }) => variableName === 'b')).toBe(
      true,
    )
  })

  it('previews a preset change and keeps the decisions', () => {
    let state = decide(baseState(), 'b', TUKEY, 'selected')
    state = decide(state, 'b', HOT_DECK, 'deselected')
    const result = compareSelections(
      { ...state, context: contextFor() },
      { ...state, context: contextFor('analysis_ready_imputation') },
    )

    expect(result.gained.map(({ rule }) => rule.id)).toContain(
      'outlier_mad_flag',
    )
    expect(result.gained.map(({ rule }) => rule.id)).not.toContain(HOT_DECK)
    expect(result.overridesKept.map(({ rule }) => rule.id).sort()).toEqual([
      HOT_DECK,
      TUKEY,
    ])

    const back = compareSelections(
      { ...state, context: contextFor('validation_outlier_review') },
      { ...state, context: contextFor() },
    )

    expect(back.lost).toContainEqual(
      expect.objectContaining({ reason: { code: 'not_preset_default' } }),
    )
    expect(back.lost.map(({ rule }) => rule.id)).not.toContain(TUKEY)
  })

  it('lists removed decisions and conditions broken by a rename', () => {
    let before = baseState()
    before = save(before, { name: 'c', type: 'count', skipPattern: 'b > 0' })
    before = decide(before, 'a', DUPLICATE, 'selected')
    const renamed = save(before, { name: 'b2' }, 'b')
    const after = removeVariableFromState(renamed, 'a')
    const context = contextFor()
    const result = compareSelections(
      { ...before, context },
      { ...after, context },
    )

    expect(result.newReviewNotes).toMatchObject([
      {
        variableName: 'c',
        ruleId: SKIP,
        problem: { code: 'unknown_variable', variable: 'b' },
      },
    ])
    expect(result.overridesRemoved).toMatchObject([
      { variableName: 'a', decision: 'selected' },
    ])
    expect(result.lost).toContainEqual(
      expect.objectContaining({
        variableName: 'a',
        reason: { code: 'variable_removed' },
      }),
    )
  })
})

const demoState = (csv: string) =>
  importVariables(createDecisionState(), importCsvDictionaryText(csv).variables)

it('leaves other variables identical after an edit', () => {
  const before = demoState(officialStatisticsDemoDictionaries[0].csv)
  const after = correctVariableInState(before, 'age', { type: 'nominal' })

  for (const preset of METHODOLOGY_PRESETS) {
    const [old, next] = [before, after].map((state) => select(state, preset))

    next.items.forEach((item, index) => {
      if (item.variable.name !== 'age') {
        expect(item).toEqual(old.items[index])
      }
    })
  }
})

function hostileVariables(): SurveyVariable[] {
  const variable = (
    name: string,
    patch: Partial<SurveyVariable> = {},
  ): SurveyVariable => ({
    name,
    label: `Label of ${name}`,
    type: 'continuous',
    role: 'analysis',
    validRange: { min: 0, max: 10 },
    valueLabels: [{ value: 1, label: 'One' }],
    declaredMissingCodes: [
      { value: -9, label: 'Refused', category: 'refusal' },
    ],
    ...patch,
  })
  const skip = [{ sourceVariable: 'x', condition: 'Ask if "x"; drop table' }]

  return [
    variable('id_by_type', { type: 'identifier' }),
    variable('id_by_role', { role: 'identifier' }),
    variable('weight_by_type', { type: 'weight' }),
    variable('weight_by_role', { role: 'weight' }),
    variable('stratum_by_role', { role: 'stratum' }),
    variable('psu_by_role', { role: 'psu' }),
    variable('geo', { type: 'geographic_code' }),
    variable('skipped', { skipPatternDependencies: skip }),
    variable('structural', {
      type: 'count',
      structuralMissingRules: [
        { id: 's', description: 's', condition: 'skipped > 0', dependsOn: [] },
      ],
    }),
    variable('__proto__'),
    variable('constructor', { role: 'weight' }),
    variable('toString', { type: 'nominal' }),
    variable('if', { type: 'date' }),
  ]
}

// The demo dictionaries share names, so each is its own set.
const variableSets: Array<[string, SurveyVariable[]]> = [
  ...officialStatisticsDemoDictionaries.map(
    ({ id, csv }): [string, SurveyVariable[]] => [
      id,
      importCsvDictionaryText(csv).variables,
    ],
  ),
  ['hostile', hostileVariables()],
]

const isProtected = (variable: SurveyVariable) =>
  ['identifier', 'weight', 'geographic_code'].includes(variable.type) ||
  ['identifier', 'weight', 'stratum', 'psu'].includes(variable.role) ||
  Boolean(variable.skipPatternDependencies?.length) ||
  Boolean(variable.structuralMissingRules?.length)

// The second context opens every optional mode; protections must still hold.
const contexts: Array<[string, Partial<RuleEngineContext>]> = [
  ['the app', {}],
  [
    'every mode',
    {
      advancedMethodsEnabled: true,
      specialistMethodsEnabled: true,
      availableAuxiliaryVariables: ['auxiliary'],
      relatedDateVariables: ['other_date'],
    },
  ],
]

describe.each(variableSets)('protections for %s', (_, variables) => {
  it.each(
    METHODOLOGY_PRESETS.flatMap((preset) =>
      (['selected', 'deselected'] as const).flatMap((decision) =>
        contexts.map(([label, extra]) => ({ preset, decision, label, extra })),
      ),
    ),
  )(
    'hold under $preset with every rule $decision ($label)',
    ({ preset, decision, extra }) => {
      let state = importVariables(createDecisionState(), variables)

      for (const { id } of state.variables) {
        for (const rule of loadDefaultRules()) {
          state = setRuleDecision(state, id, rule.id, decision)
        }
      }

      const context = { ...contextFor(preset), ...extra }
      const { selectedByName } = deriveRuleSelection({ ...state, context })
      // Auxiliaries that are not in the plan would be an error of their own.
      const plan = createCleaningPlanFromSelectedRules(
        project(preset),
        variables,
        selectedByName,
        { ...context, availableAuxiliaryVariables: [] },
      )
      const protectedNames = new Set(
        variables.filter(isProtected).map(({ name }) => name),
      )

      expect(validateCleaningPlan(plan).errors).toEqual([])
      expect(
        plan.steps
          .filter((step) => step.type === 'imputation')
          .flatMap((step) => step.variables)
          .filter((name) => protectedNames.has(name)),
      ).toEqual([])
      if (decision === 'selected' && variables.some((v) => !isProtected(v))) {
        expect(plan.steps.some((step) => step.type === 'imputation')).toBe(true)
      }
    },
  )
})

describe('without decisions', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2027-01-02T00:00:00Z') })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it.each(METHODOLOGY_PRESETS)(
    'plans and scripts are unchanged under %s',
    (preset) => {
      const context = contextFor(preset)

      for (const [, variables] of variableSets) {
        const state = importVariables(createDecisionState(), variables)
        const build = (ids: Record<string, string[]>) =>
          createCleaningPlanFromSelectedRules(
            project(preset),
            variables,
            ids,
            context,
          )
        const expected = build(createDefaultSelectedRuleIds(variables, context))
        const actual = build(
          deriveRuleSelection({ ...state, context }).selectedByName,
        )

        expect(JSON.stringify(actual)).toBe(JSON.stringify(expected))
        expect(renderScriptsForPlan(actual, [...TARGET_LANGUAGES])).toEqual(
          renderScriptsForPlan(expected, [...TARGET_LANGUAGES]),
        )
      }
    },
  )
})
