import {
  stepsRequiringAdaptation,
  type CleaningPlan,
  type ConditionProblem,
  type SurveyVariable,
} from '../../core'
import {
  createCleaningStepsFromRules,
  getApplicableRules,
  getBlockedRules,
  getRuleUnavailability,
  loadDefaultRules,
  type BlockedRule,
  type CleaningRule,
  type RuleEngineContext,
} from '../../rules'
import {
  getDefaultSelectedRuleIdsForPreset,
  getPresetRuleOptions,
  updateVariableTypeRole,
} from './appState'
import {
  removeManualVariable,
  saveManualVariable,
  type ManualVariableFormValues,
  type ManualVariableSaveResult,
} from './manualEntry'
import type {
  DecisionReviewItem,
  DecisionState,
  ProjectVariable,
  RuleDecision,
  RuleOverrides,
  SelectedRuleIdsByVariable,
} from './workflowTypes'

// Only variables and analyst decisions are stored. The selection is always
// derived from them and the context, so no edit can discard a decision.

export function createDecisionState(): DecisionState {
  return { variables: [], overrides: {}, removed: [], nextVariableNumber: 1 }
}

/** A new dictionary starts afresh, but IDs are still never reused. */
export function importVariables(
  state: DecisionState,
  variables: SurveyVariable[],
): DecisionState {
  const next = assignIds(
    { ...createDecisionState(), nextVariableNumber: state.nextVariableNumber },
    variables,
  )

  return {
    ...next,
    variables: next.variables.map((entry) => ({
      ...entry,
      imported: { type: entry.variable.type, role: entry.variable.role },
    })),
  }
}

export function correctVariableInState(
  state: DecisionState,
  variableName: string,
  patch: Partial<Pick<SurveyVariable, 'type' | 'role'>>,
): DecisionState {
  return assignIds(
    state,
    updateVariableTypeRole(plainVariables(state), variableName, patch),
  )
}

/** Adds a manual variable, or edits one, which keeps its ID even if renamed. */
export function saveVariableInState(
  state: DecisionState,
  formValues: ManualVariableFormValues,
  editingName?: string,
): { state: DecisionState; result: ManualVariableSaveResult } {
  const result = saveManualVariable(
    plainVariables(state),
    formValues,
    editingName,
  )

  return {
    state:
      result.messages.length === 0 ? assignIds(state, result.variables) : state,
    result,
  }
}

export function removeVariableFromState(
  state: DecisionState,
  variableName: string,
): DecisionState {
  const remaining = new Set(
    removeManualVariable(plainVariables(state), variableName),
  )
  const overrides = { ...state.overrides }
  const removed = [...state.removed]

  state.variables
    .filter(({ variable }) => !remaining.has(variable))
    .forEach(({ id, variable }) => {
      Object.entries(overrides[id] ?? {}).forEach(([ruleId, decision]) => {
        removed.push({
          variableId: id,
          variableName: variable.name,
          ruleId,
          decision,
        })
      })
      delete overrides[id]
    })

  return {
    ...state,
    variables: state.variables.filter(({ variable }) =>
      remaining.has(variable),
    ),
    overrides,
    removed,
  }
}

/** Records a decision; `undefined` returns the rule to no decision. */
export function setRuleDecision(
  state: DecisionState,
  variableId: string,
  ruleId: string,
  decision: RuleDecision | undefined,
): DecisionState {
  if (!state.variables.some(({ id }) => id === variableId)) {
    return state
  }

  const own = { ...state.overrides[variableId] }
  const overrides: RuleOverrides = { ...state.overrides, [variableId]: own }

  if (decision) {
    own[ruleId] = decision
  } else {
    delete own[ruleId]
  }

  if (Object.keys(own).length === 0) {
    delete overrides[variableId]
  }

  return { ...state, overrides }
}

export function discardDecisions(state: DecisionState): DecisionState {
  return { ...state, overrides: {} }
}

export function countDecisions({ overrides }: DecisionState): number {
  return Object.values(overrides).reduce(
    (total, own) => total + Object.keys(own).length,
    0,
  )
}

export function plainVariables(
  state: Pick<DecisionState, 'variables'>,
): SurveyVariable[] {
  return state.variables.map(({ variable }) => variable)
}

export interface SelectionInput {
  variables: ProjectVariable[]
  overrides: RuleOverrides
  context: RuleEngineContext
}

export interface OverrideNotInEffect {
  variableId: string
  variableName: string
  rule: CleaningRule
  decision: RuleDecision
  /** Translate with translateBlockedRuleReason. */
  reason: BlockedRule
}

export interface RuleSelection {
  items: DecisionReviewItem[]
  selectedByName: SelectedRuleIdsByVariable
  overridesNotInEffect: OverrideNotInEffect[]
}

/** The final selection: a pure function of variables, context and overrides. */
export function deriveRuleSelection({
  variables,
  overrides,
  context,
}: SelectionInput): RuleSelection {
  const ruleLibrary = context.rules ?? loadDefaultRules()
  const overridesNotInEffect: OverrideNotInEffect[] = []

  const items = variables.map(({ id, variable }): DecisionReviewItem => {
    const decisions = overrides[id] ?? {}
    // Protections and requirements are applied here, before any decision.
    const applicable = getApplicableRules(variable, context)
    const applicableIds = new Set(applicable.map((rule) => rule.id))
    const offered = getPresetRuleOptions(variable, context)
    const offeredIds = new Set(offered.map((rule) => rule.id))
    const defaults = new Set(
      getDefaultSelectedRuleIdsForPreset(offered, context),
    )

    ruleLibrary.forEach((rule) => {
      const decision = decisions[rule.id]

      if (!decision || applicableIds.has(rule.id)) {
        return
      }

      const reason = getRuleUnavailability(variable, rule, context)

      if (reason) {
        overridesNotInEffect.push({
          variableId: id,
          variableName: variable.name,
          rule,
          decision,
          reason,
        })
      }
    })

    return {
      variableId: id,
      variable,
      decisions,
      // A rule with a decision stays listed even if the preset omits it.
      recommendedRules: applicable.filter(
        (rule) => offeredIds.has(rule.id) || decisions[rule.id],
      ),
      selectedRuleIds: applicable
        .filter((rule) =>
          decisions[rule.id]
            ? decisions[rule.id] === 'selected'
            : defaults.has(rule.id),
        )
        .map((rule) => rule.id),
      blockedRules: getBlockedRules(variable, context),
    }
  })

  return {
    items,
    selectedByName: Object.fromEntries(
      items.map((item) => [item.variable.name, item.selectedRuleIds]),
    ),
    overridesNotInEffect,
  }
}

export interface RuleChange {
  variableId: string
  variableName: string
  rule: CleaningRule
}

export type LostReason =
  | { code: 'unavailable'; block: BlockedRule }
  | { code: 'not_preset_default' | 'deselected' | 'variable_removed' }

export interface ReviewNote {
  variableId: string
  variableName: string
  ruleId: string
  stepId: string
  text: string
  problem: ConditionProblem
}

export interface OverrideEntry extends RuleChange {
  decision: RuleDecision
}

export interface SelectionComparison {
  gained: RuleChange[]
  lost: Array<RuleChange & { reason: LostReason }>
  /** Decisions that still apply after the change. */
  overridesKept: OverrideEntry[]
  overridesNotInEffect: OverrideNotInEffect[]
  /** Decisions whose variable no longer exists. */
  overridesRemoved: OverrideEntry[]
  /** Conditions of selected checks that newly require adaptation. */
  newReviewNotes: ReviewNote[]
}

/** What an edit or a preset change does, without applying it. */
export function compareSelections(
  before: SelectionInput,
  after: SelectionInput,
): SelectionComparison {
  const ruleById = new Map(
    [
      ...(before.context.rules ?? loadDefaultRules()),
      ...(after.context.rules ?? loadDefaultRules()),
    ].map((rule) => [rule.id, rule]),
  )
  const beforeSelection = deriveRuleSelection(before)
  const afterSelection = deriveRuleSelection(after)
  const afterItems = new Map(
    afterSelection.items.map((item) => [item.variableId, item]),
  )
  const beforeItems = new Map(
    beforeSelection.items.map((item) => [item.variableId, item]),
  )
  const change = (item: DecisionReviewItem, ruleId: string): RuleChange => ({
    variableId: item.variableId,
    variableName: item.variable.name,
    rule: ruleById.get(ruleId)!,
  })

  const gained = afterSelection.items.flatMap((item) => {
    const had = new Set(beforeItems.get(item.variableId)?.selectedRuleIds)

    return item.selectedRuleIds
      .filter((ruleId) => !had.has(ruleId))
      .map((ruleId) => change(item, ruleId))
  })

  const lost = beforeSelection.items.flatMap((item) => {
    const next = afterItems.get(item.variableId)
    const has = new Set(next?.selectedRuleIds)

    return item.selectedRuleIds
      .filter((ruleId) => !has.has(ruleId))
      .map((ruleId) => ({
        ...change(next ?? item, ruleId),
        reason: lostReason(next, ruleById.get(ruleId)!, after.context),
      }))
  })

  const entries = (
    items: DecisionReviewItem[],
    include: (item: DecisionReviewItem, ruleId: string) => boolean,
  ): OverrideEntry[] =>
    items.flatMap((item) =>
      Object.entries(item.decisions)
        .filter(([ruleId]) => ruleById.has(ruleId) && include(item, ruleId))
        .map(([ruleId, decision]) => ({ ...change(item, ruleId), decision })),
    )

  const notInEffect = new Set(
    afterSelection.overridesNotInEffect.map(
      (entry) => `${entry.variableId}|${entry.rule.id}`,
    ),
  )
  const knownNotes = new Set(reviewNotes(before, beforeSelection).map(noteKey))

  return {
    gained,
    lost,
    overridesKept: entries(
      afterSelection.items,
      (item, ruleId) => !notInEffect.has(`${item.variableId}|${ruleId}`),
    ),
    overridesNotInEffect: afterSelection.overridesNotInEffect,
    overridesRemoved: entries(
      beforeSelection.items,
      (item) => !afterItems.has(item.variableId),
    ),
    newReviewNotes: reviewNotes(after, afterSelection).filter(
      (note) => !knownNotes.has(noteKey(note)),
    ),
  }
}

function lostReason(
  next: DecisionReviewItem | undefined,
  rule: CleaningRule,
  context: RuleEngineContext,
): LostReason {
  if (!next) {
    return { code: 'variable_removed' }
  }

  const block = getRuleUnavailability(next.variable, rule, context)

  if (block) {
    return { code: 'unavailable', block }
  }

  return {
    code:
      next.decisions[rule.id] === 'deselected'
        ? 'deselected'
        : 'not_preset_default',
  }
}

function reviewNotes(
  { context }: SelectionInput,
  selection: RuleSelection,
): ReviewNote[] {
  const rules = context.rules ?? loadDefaultRules()
  const variables = selection.items.map((item) => item.variable)

  return selection.items.flatMap((item) => {
    const steps = createCleaningStepsFromRules(
      item.variable,
      rules.filter((rule) => item.selectedRuleIds.includes(rule.id)),
      context,
    )
    const ruleIdByStep = new Map(
      steps.map((step) => [step.id, String(step.parameters.ruleId)]),
    )

    // Only the variables and steps of a plan are read.
    return stepsRequiringAdaptation({ variables, steps } as CleaningPlan).map(
      ({ stepId, text, problem }) => ({
        variableId: item.variableId,
        variableName: item.variable.name,
        ruleId: ruleIdByStep.get(stepId)!,
        stepId,
        text,
        problem,
      }),
    )
  })
}

// Without names, so that a rename alone does not make an old note look new.
function noteKey({ variableId, ruleId, problem }: ReviewNote): string {
  return [variableId, ruleId, problem.code, problem.variable ?? ''].join('|')
}

// Edits keep positions and additions append, so IDs follow positions.
function assignIds(
  state: DecisionState,
  variables: SurveyVariable[],
): DecisionState {
  let next = state.nextVariableNumber

  return {
    ...state,
    variables: variables.map((variable, index) => ({
      ...state.variables[index],
      id: state.variables[index]?.id ?? `v${next++}`,
      variable,
    })),
    nextVariableNumber: next,
  }
}
