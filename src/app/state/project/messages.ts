// Why a file was refused, and what could not be restored from one. Codes and
// parameters only: the text is chosen when it is shown.
import { translate, type LanguageCode } from '../../../i18n'

export const REFUSAL_CODES = [
  'too_large',
  'bad_encoding',
  'not_json',
  'too_deep',
  'non_finite_number',
  'forbidden_key',
  'not_a_project',
  'newer_version',
  'unsupported_version',
  'invalid_structure',
  'invalid_date',
  'duplicate_id',
  'inconsistent_ids',
  'unreadable',
] as const

export const NOTICE_CODES = [
  'app_build_differs',
  'rule_library_differs',
  'unknown_rule_decision',
  'converted_from_plan',
  'plan_preset_unknown',
  'plan_targets_unknown',
  'plan_language_unknown',
  'plan_details_unknown',
  'plan_decision_origin_unknown',
  'plan_import_warnings_unknown',
  'plan_imported_values_unknown',
  'plan_removed_variables_unknown',
  'plan_history_unknown',
  'plan_assumptions_differ',
  'plan_decision_inferred',
  'plan_step_not_restored',
  'plan_step_differs',
  'plan_step_added',
  'record_key_needed',
  'duplicate_deselected_kept',
  'plan_record_unknown',
  'plan_deselected_rules_unknown',
] as const

export type NoticeGroup = 'notRestored' | 'versions' | 'check'

export const NOTICE_GROUPS: Record<(typeof NOTICE_CODES)[number], NoticeGroup> =
  {
    app_build_differs: 'versions',
    rule_library_differs: 'versions',
    unknown_rule_decision: 'check',
    converted_from_plan: 'check',
    plan_preset_unknown: 'notRestored',
    plan_targets_unknown: 'notRestored',
    plan_language_unknown: 'notRestored',
    plan_details_unknown: 'notRestored',
    plan_decision_origin_unknown: 'check',
    plan_import_warnings_unknown: 'notRestored',
    plan_imported_values_unknown: 'notRestored',
    plan_removed_variables_unknown: 'notRestored',
    plan_history_unknown: 'notRestored',
    plan_assumptions_differ: 'notRestored',
    plan_decision_inferred: 'check',
    plan_step_not_restored: 'notRestored',
    plan_step_differs: 'check',
    plan_step_added: 'check',
    record_key_needed: 'check',
    duplicate_deselected_kept: 'check',
    plan_record_unknown: 'check',
    plan_deselected_rules_unknown: 'notRestored',
  }

export type MessageParams = Record<string, string | number>

export interface Refusal {
  code: (typeof REFUSAL_CODES)[number]
  params?: MessageParams
}

export interface Notice {
  code: (typeof NOTICE_CODES)[number]
  params?: MessageParams
}

export function translateRefusal(
  language: LanguageCode,
  { code, params }: Refusal,
): string {
  return translate(language, `project.refusal.${code}`, params)
}

export function translateNotice(
  language: LanguageCode,
  { code, params }: Notice,
): string {
  // A plan from 0.9.0 names no build.
  const key =
    code === 'app_build_differs' && params?.saved === '?'
      ? 'app_build_unknown'
      : code

  return translate(language, `project.notice.${key}`, params)
}
