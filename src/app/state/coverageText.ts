// The words for what a script checks, shared by the interface and the summary.
import type { TargetLanguage } from '../../core'
import { translate, type LanguageCode } from '../../i18n'
import type { CheckCoverage } from '../../renderers'
import { VERIFICATION } from '../../renderers/verification'

export function checkReasonText(
  language: LanguageCode,
  check: CheckCoverage,
): string {
  return check.reason
    ? translate(language, `coverage.reason.${check.reason.code}`, {
        variable: check.reason.variable ?? check.variables[0] ?? '',
      })
    : ''
}

export function verificationText(
  language: LanguageCode,
  target: TargetLanguage,
): string {
  const { status, version = '', date = '' } = VERIFICATION[target]

  return translate(language, `verification.${status}`, { version, date })
}
