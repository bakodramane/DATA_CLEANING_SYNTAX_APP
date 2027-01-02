import {
  renameInCondition,
  stepsRequiringAdaptation,
  type CleaningPlan,
  type ConditionProblem,
  type DuplicateCheckState,
  type RecordUnit,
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
import {
  checkRuleCondition,
  duplicateCheckState,
  emptyRecord,
  recordChecks,
  resolveRules,
  withRecordKey,
} from './recordChecks'
import type {
  ConsistencyRule,
  DecisionReviewItem,
  DecisionState,
  ProjectVariable,
  RecordDefinition,
  ResolvedRule,
  RuleDecision,
  RuleOverrides,
  SelectedRuleIdsByVariable,
} from './workflowTypes'

// Only variables and analyst decisions are stored. The selection is always
// derived from them and the context, so no edit can discard a decision.

export function createDecisionState(): DecisionState {
  return {
    variables: [],
    overrides: {},
    removed: [],
    nextVariableNumber: 1,
    record: emptyRecord(),
    consistencyRules: [],
    nextRuleNumber: 1,
  }
}

/**
 * A new dictionary starts afresh, but IDs are still never reused. The record
 * unit stays; the key is not matched by name, and is reported as lost.
 */
export function importVariables(
  state: DecisionState,
  variables: SurveyVariable[],
): DecisionState {
  const { unit, unitName } = state.record
  const next = assignIds(
    {
      ...createDecisionState(),
      nextVariableNumber: state.nextVariableNumber,
      nextRuleNumber: state.nextRuleNumber,
      record: {
        ...emptyRecord(),
        ...(unit ? { unit } : {}),
        unitName,
        lostKey: [...state.record.lostKey, ...keyNames(state)],
      },
    },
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

  const kept = state.variables.filter(({ variable }) => remaining.has(variable))
  const ids = new Set(kept.map(({ id }) => id))
  const lost = state.variables
    .filter(({ id }) => !ids.has(id) && state.record.key.includes(id))
    .map(({ variable }) => variable.name)

  return {
    ...state,
    variables: kept,
    overrides,
    removed,
    record:
      lost.length > 0
        ? {
            ...state.record,
            key: state.record.key.filter((id) => ids.has(id)),
            lostKey: [...state.record.lostKey, ...lost],
          }
        : state.record,
  }
}

export function keyNames({
  record,
  variables,
}: Pick<DecisionState, 'record' | 'variables'>): string[] {
  return record.key.flatMap(
    (id) => variables.find((entry) => entry.id === id)?.variable.name ?? [],
  )
}

function setRecord(
  state: DecisionState,
  patch: Partial<RecordDefinition>,
): DecisionState {
  const record = { ...state.record, ...patch }

  // An absent choice is absent, not undefined, so that content compares.
  if (!record.unit) {
    delete record.unit
  }

  if (!record.duplicates) {
    delete record.duplicates
  }

  return { ...state, record }
}

export function setRecordUnit(
  state: DecisionState,
  unit: RecordUnit | undefined,
  unitName = state.record.unitName,
): DecisionState {
  return setRecord(state, { unit, unitName })
}

export function setKeyVariable(
  state: DecisionState,
  variableId: string,
  included: boolean,
): DecisionState {
  const others = state.record.key.filter((id) => id !== variableId)
  const known = state.variables.some(({ id }) => id === variableId)

  return setRecord(state, {
    key: included && known ? [...others, variableId] : others,
  })
}

/** The analyst says the key as shown is complete. */
export function confirmKey(state: DecisionState): DecisionState {
  return setRecord(state, { lostKey: [] })
}

export function setDuplicateDecision(
  state: DecisionState,
  duplicates: RuleDecision | undefined,
): DecisionState {
  return setRecord(state, { duplicates })
}

export interface RuleDraft {
  name: string
  condition: string
  reason: string
}

export type RuleSaveProblem =
  | { code: 'name_required' | 'reason_required' }
  | { code: 'condition'; problem: ConditionProblem }

/** Adds a comparison rule, or replaces one. Only a runnable one is accepted. */
export function saveConsistencyRule(
  state: DecisionState,
  draft: RuleDraft,
  editingId?: string,
): { state: DecisionState; problems: RuleSaveProblem[]; ruleId?: string } {
  const name = draft.name.trim()
  const condition = draft.condition.trim()
  const reason = draft.reason.trim()
  const check = checkRuleCondition(condition, plainVariables(state))
  const problems: RuleSaveProblem[] = [
    ...(name ? [] : [{ code: 'name_required' as const }]),
    ...(check.ok
      ? []
      : [{ code: 'condition' as const, problem: check.problem }]),
    ...(reason ? [] : [{ code: 'reason_required' as const }]),
  ]

  if (problems.length > 0 || !check.ok) {
    return { state, problems }
  }

  const existing = state.consistencyRules.find(({ id }) => id === editingId)
  const rule: ConsistencyRule = {
    id: existing?.id ?? `r${state.nextRuleNumber}`,
    name,
    condition,
    reason,
    selected: existing?.selected ?? true,
    refs: check.variables.map((variable) => ({
      id: state.variables.find((entry) => entry.variable.name === variable)!.id,
      name: variable,
    })),
  }

  return {
    state: {
      ...state,
      consistencyRules: existing
        ? state.consistencyRules.map((item) =>
            item.id === rule.id ? rule : item,
          )
        : [...state.consistencyRules, rule],
      nextRuleNumber: state.nextRuleNumber + (existing ? 0 : 1),
    },
    problems: [],
    ruleId: rule.id,
  }
}

export function removeConsistencyRule(
  state: DecisionState,
  ruleId: string,
): DecisionState {
  return {
    ...state,
    consistencyRules: state.consistencyRules.filter(({ id }) => id !== ruleId),
  }
}

export function selectConsistencyRule(
  state: DecisionState,
  ruleId: string,
  selected: boolean,
): DecisionState {
  return {
    ...state,
    consistencyRules: state.consistencyRules.map((rule) =>
      rule.id === ruleId ? { ...rule, selected } : rule,
    ),
  }
}

// A renamed variable is renamed in the conditions that read it, from their
// parsed form. One that cannot be written leaves its rule as it was.
function followRenames(state: DecisionState): DecisionState {
  const current = new Map(
    state.variables.map(({ id, variable }) => [id, variable.name]),
  )

  return {
    ...state,
    consistencyRules: state.consistencyRules.map((rule) =>
      rule.refs.reduce<ConsistencyRule>((next, { id, name }) => {
        const now = current.get(id)
        const condition =
          now !== undefined && now !== name
            ? renameInCondition(next.condition, name, now)
            : undefined

        return condition === undefined
          ? next
          : {
              ...next,
              condition,
              refs: next.refs.map((ref) =>
                ref.id === id ? { id, name: now! } : ref,
              ),
            }
      }, rule),
    ),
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
  return setRecord({ ...state, overrides: {} }, { duplicates: undefined })
}

export function countDecisions({ overrides, record }: DecisionState): number {
  return Object.values(overrides).reduce(
    (total, own) => total + Object.keys(own).length,
    record.duplicates ? 1 : 0,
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
  record?: RecordDefinition
  consistencyRules?: ConsistencyRule[]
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
  record,
  context: given,
}: SelectionInput): RuleSelection {
  const context = record ? withRecordKey(given, { record, variables }) : given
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
  /** Set when the change turns the key's duplicate check on or off. */
  duplicateCheck?: DuplicateCheckState
  /** Key variables that the change removed. */
  lostKey: string[]
  /** Comparison rules that the change made inapplicable. */
  rulesBlocked: ResolvedRule[]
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
        reason: lostReason(
          next,
          ruleById.get(ruleId)!,
          after.record
            ? withRecordKey(after.context, {
                record: after.record,
                variables: after.variables,
              })
            : after.context,
        ),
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

  const blocked = (input: SelectionInput) =>
    resolveRules({
      consistencyRules: input.consistencyRules ?? [],
      variables: input.variables,
    }).filter(({ problem }) => problem)
  const alreadyBlocked = new Set(blocked(before).map(({ rule }) => rule.id))
  const duplicates = (input: SelectionInput) =>
    duplicateCheckState(
      recordChecks({
        record: input.record ?? emptyRecord(),
        consistencyRules: [],
        variables: input.variables,
      }),
      input.context.methodologyPreset ?? 'basic_validation',
    )
  const duplicateAfter = duplicates(after)
  const alreadyLost = before.record?.lostKey.length ?? 0

  return {
    ...(duplicates(before) !== duplicateAfter
      ? { duplicateCheck: duplicateAfter }
      : {}),
    lostKey: (after.record?.lostKey ?? []).slice(alreadyLost),
    rulesBlocked: blocked(after).filter(
      ({ rule }) => !alreadyBlocked.has(rule.id),
    ),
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

  return followRenames({
    ...state,
    variables: variables.map((variable, index) => ({
      ...state.variables[index],
      id: state.variables[index]?.id ?? `v${next++}`,
      variable,
    })),
    nextVariableNumber: next,
  })
}
