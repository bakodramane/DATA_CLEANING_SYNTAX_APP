import { conditionProblemMessage } from '../../core'
import {
  translate,
  translateBlockedRuleReason,
  translateKnownMessage,
  type LanguageCode,
} from '../../i18n'
import {
  compareSelections,
  countDecisions,
  type LostReason,
  type ReviewNote,
  type SelectionComparison,
  type SelectionInput,
} from './decisions'
import type { BlockedRule } from '../../rules'
import { isManualVariable } from './manualEntry'
import type { DecisionState } from './workflowTypes'

export interface EditNotice {
  lost: SelectionComparison['lost']
  /** Decisions that had an effect, or did not exist, before this change. */
  notInEffect: SelectionComparison['overridesNotInEffect']
  removed: SelectionComparison['overridesRemoved']
  notes: ReviewNote[]
  gainedCount: number
  /** Key variables removed: no duplicate check until confirmed. */
  lostKey: string[]
  rules: SelectionComparison['rulesBlocked']
}

/** What an edit changed, or undefined when it changed nothing worth telling. */
export function editNotice(
  before: SelectionInput,
  after: SelectionInput,
): EditNotice | undefined {
  const change = compareSelections(before, after)
  const known = new Set(
    compareSelections(before, before).overridesNotInEffect.map(
      (entry) => `${entry.variableId}|${entry.rule.id}`,
    ),
  )
  const notice: EditNotice = {
    lost: change.lost,
    notInEffect: change.overridesNotInEffect.filter(
      (entry) => !known.has(`${entry.variableId}|${entry.rule.id}`),
    ),
    removed: change.overridesRemoved,
    notes: change.newReviewNotes,
    gainedCount: change.gained.length,
    lostKey: change.lostKey,
    rules: change.rulesBlocked,
  }

  return notice.lost.length ||
    notice.notInEffect.length ||
    notice.removed.length ||
    notice.notes.length ||
    notice.lostKey.length ||
    notice.rules.length ||
    notice.gainedCount
    ? notice
    : undefined
}

export interface WorkAtRisk {
  recordKey: number
  comparisonRules: number
  decisions: number
  manualVariables: number
  corrections: number
}

/** What replacing the variables would lose, or undefined when nothing. */
export function workAtRisk(state: DecisionState): WorkAtRisk | undefined {
  const risk = {
    recordKey: state.record.key.length > 0 ? 1 : 0,
    comparisonRules: state.consistencyRules.length,
    decisions: countDecisions(state),
    manualVariables: state.variables.filter(({ variable }) =>
      isManualVariable(variable),
    ).length,
    corrections: state.variables.filter(
      ({ variable, imported }) =>
        imported &&
        (variable.type !== imported.type || variable.role !== imported.role),
    ).length,
  }

  return Object.values(risk).some((count) => count > 0) ? risk : undefined
}

const RULE_NAMING_CODES = [
  'rule_excluded_by_user',
  'missing_required_metadata',
  'variable_type_not_applicable',
  'variable_role_not_applicable',
  'specialist_mode_required',
  'advanced_mode_required',
]

/** A blocked-rule reason for a line that already names the rule. */
export function translateShortReason(
  language: LanguageCode,
  blockedRule: BlockedRule,
): string {
  return RULE_NAMING_CODES.includes(blockedRule.code)
    ? translate(language, `change.short.${blockedRule.code}`, {
        variable: blockedRule.variableName,
      })
    : translateBlockedRuleReason(language, blockedRule)
}

export function translateLostReason(
  language: LanguageCode,
  reason: LostReason,
): string {
  return reason.code === 'unavailable'
    ? translateShortReason(language, reason.block)
    : translate(language, `change.reason.${reason.code}`)
}

export function translateReviewNote(
  language: LanguageCode,
  note: ReviewNote,
): string {
  return translateKnownMessage(
    language,
    conditionProblemMessage(note.stepId, note.problem),
  )
}
