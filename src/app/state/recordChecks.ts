// The record key and the analyst's comparison rules, resolved against the
// variables as they are now, and turned into plan steps. No function here
// changes a rule or the key.
import {
  checkCondition,
  conditionVariables,
  parseCondition,
  type CleaningStep,
  type ConditionProblem,
  type DuplicateCheckState,
  type PlanRecord,
  type SurveyVariable,
} from '../../core'
import { getRendererCapability } from '../../renderers'
import {
  getMethodologyPresetDefinition,
  type CleaningRule,
  type MethodologyPresetId,
  type RuleEngineContext,
} from '../../rules'
import type {
  ConsistencyRule,
  DecisionState,
  ProjectVariable,
  RecordChecks,
  RecordDefinition,
  ResolvedRule,
} from './workflowTypes'

export const KEY_STEP_ID = 'step_record_key_duplicates'
export const RULE_STEP_PREFIX = 'step_rule_'
/** The rule whose wording and citations the key check takes. */
export const IDENTIFIER_RULE_ID = 'duplicate_identifier_check'

export function emptyRecord(): RecordDefinition {
  return { unitName: '', key: [], lostKey: [] }
}

export function emptyRecordChecks(): RecordChecks {
  return { unitName: '', keyNames: [], keyIncomplete: false, rules: [] }
}

const byName = (variables: SurveyVariable[]) =>
  new Map(variables.map((variable) => [variable.name, variable]))

export type RuleCheck =
  | { ok: true; variables: string[] }
  | { ok: false; problem: ConditionProblem }

/** Whether a condition text can be run on these variables. */
export function checkRuleCondition(
  text: string,
  variables: SurveyVariable[],
): RuleCheck {
  const condition = parseCondition(text.trim())

  if (!condition) {
    return { ok: false, problem: { code: 'unparsed' } }
  }

  const problem = checkCondition(condition, byName(variables))

  return problem
    ? { ok: false, problem }
    : { ok: true, variables: conditionVariables(condition) }
}

/** The context with the key as it is now, so that the key is protected. */
export function withRecordKey(
  context: RuleEngineContext,
  { record, variables }: Pick<DecisionState, 'record' | 'variables'>,
): RuleEngineContext {
  const names = new Map(
    variables.map(({ id, variable }) => [id, variable.name]),
  )

  return {
    ...context,
    recordKey: record.key.flatMap((id) => names.get(id) ?? []),
  }
}

export function resolveRule(
  rule: ConsistencyRule,
  entries: ProjectVariable[],
): ResolvedRule {
  const current = new Map(
    entries.map(({ id, variable }) => [id, variable.name]),
  )
  const variables = rule.refs.flatMap(({ id }) => current.get(id) ?? [])
  const gone = rule.refs.find(({ id }) => !current.has(id))
  const renamed = rule.refs.find(
    ({ id, name }) => current.has(id) && current.get(id) !== name,
  )
  const check = checkRuleCondition(
    rule.condition,
    entries.map(({ variable }) => variable),
  )
  const problem: ConditionProblem | undefined = gone
    ? { code: 'variable_removed', variable: gone.name }
    : renamed
      ? { code: 'name_not_writable', variable: renamed.name }
      : check.ok
        ? undefined
        : check.problem

  return { rule, variables, ...(problem ? { problem } : {}) }
}

export function resolveRules({
  consistencyRules,
  variables,
}: Pick<DecisionState, 'consistencyRules' | 'variables'>): ResolvedRule[] {
  return consistencyRules.map((rule) => resolveRule(rule, variables))
}

export function recordChecks({
  record,
  consistencyRules,
  variables,
}: Pick<
  DecisionState,
  'record' | 'consistencyRules' | 'variables'
>): RecordChecks {
  const names = new Map(
    variables.map(({ id, variable }) => [id, variable.name]),
  )
  const keyNames = record.key.flatMap((id) => names.get(id) ?? [])

  return {
    unit: record.unit,
    unitName: record.unitName,
    keyNames,
    keyIncomplete:
      record.lostKey.length > 0 || keyNames.length < record.key.length,
    duplicates: record.duplicates,
    rules: resolveRules({ consistencyRules, variables }).filter(
      ({ rule }) => rule.selected,
    ),
  }
}

export function presetChecksDuplicates(preset: MethodologyPresetId): boolean {
  return getMethodologyPresetDefinition(preset).defaultFamilies.includes(
    'duplicate_identifier_checks',
  )
}

export function duplicateCheckState(
  checks: RecordChecks,
  preset: MethodologyPresetId,
): DuplicateCheckState {
  if (checks.keyIncomplete) {
    return 'key_incomplete'
  }

  if (checks.keyNames.length === 0) {
    return 'no_key'
  }

  if (checks.duplicates === 'deselected') {
    return 'deselected'
  }

  return checks.duplicates === 'selected' || presetChecksDuplicates(preset)
    ? 'included'
    : 'not_in_preset'
}

export function planRecord(
  checks: RecordChecks,
  preset: MethodologyPresetId,
): PlanRecord {
  const { unit, unitName, keyNames, keyIncomplete } = checks

  return {
    ...(unit ? { unit } : {}),
    ...(unit === 'other' && unitName.trim()
      ? { unitName: unitName.trim() }
      : {}),
    // A key that has lost a part is not written at all.
    ...(keyNames.length > 0 && !keyIncomplete ? { key: keyNames } : {}),
    duplicateCheck: duplicateCheckState(checks, preset),
  }
}

export function keyStep(keys: string[], rule: CleaningRule): CleaningStep {
  return {
    id: KEY_STEP_ID,
    type: 'duplicate_id_check',
    variables: keys,
    parameters: { recordKey: true, checkMissingIds: true },
    rationale:
      'Each record must be unique on the record key. Records that share a key are flagged; none is removed.',
    citationKeys: rule.citationKeys,
    severity: 'error',
    defaultAction: 'flag',
    isAutomatic: true,
    requiresReview: true,
    rendererSupport: rule.rendererSupport ?? {},
  }
}

export function consistencyStep({
  rule,
  variables,
  problem,
}: ResolvedRule): CleaningStep {
  return {
    id: `${RULE_STEP_PREFIX}${rule.id}`,
    type: 'consistency_check',
    variables,
    parameters: {
      condition: rule.condition,
      ruleName: rule.name,
      analystRuleId: rule.id,
      source: 'analyst',
      ...(problem ? { unavailable: problem } : {}),
    },
    rationale: rule.reason,
    citationKeys: [],
    severity: 'warning',
    defaultAction: 'flag',
    isAutomatic: false,
    requiresReview: true,
    rendererSupport: Object.fromEntries(
      (['spss18', 'stata14', 'r', 'python'] as const).map((language) => [
        language,
        getRendererCapability('consistency_check', language),
      ]),
    ),
  }
}
