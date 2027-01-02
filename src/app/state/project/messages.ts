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
] as const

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
  return translate(language, `project.notice.${code}`, params)
}
