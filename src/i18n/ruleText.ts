import { stepRuleIds } from '../core'
import type { CleaningStep } from '../core'
import type { BlockedRule, CleaningRule, RuleWarning } from '../rules'
import { translate, translateWithFallback, type LanguageCode } from './index'

export function translateRuleLabel(
  language: LanguageCode,
  rule: CleaningRule,
): string {
  return translateWithFallback(language, ruleKey(rule, 'label'), rule.label)
}

export function translateRuleDescription(
  language: LanguageCode,
  rule: CleaningRule,
): string {
  return translateWithFallback(
    language,
    ruleKey(rule, 'description'),
    rule.description,
  )
}

export function translateRuleRationale(
  language: LanguageCode,
  rule: CleaningRule,
): string {
  return translateWithFallback(
    language,
    ruleKey(rule, 'rationale'),
    rule.rationale,
  )
}

export function translateRuleWarning(
  language: LanguageCode,
  rule: CleaningRule,
  warning: RuleWarning,
): string {
  return translateWithFallback(
    language,
    `${ruleKey(rule, 'warning')}.${warning.code}`,
    warning.message,
  )
}

export function translateBlockedRuleReason(
  language: LanguageCode,
  blockedRule: BlockedRule,
): string {
  return translateWithFallback(
    language,
    `blockedRule.${blockedRule.code}`,
    blockedRule.reason,
    {
      rule: translateRuleLabel(language, blockedRule.rule),
      variable: blockedRule.variableName,
    },
  )
}

export function translateStepRationale(
  language: LanguageCode,
  step: CleaningStep,
): string {
  // The analyst's own reason stays as written.
  if (step.parameters.source === 'analyst') {
    return step.rationale
  }

  if (step.parameters.recordKey === true) {
    return translateWithFallback(
      language,
      'recordKey.rationale',
      step.rationale,
    )
  }

  const ruleIds = stepRuleIds(step)
  const { combinedRationales } = step.parameters
  const parts =
    ruleIds.length > 1 && Array.isArray(combinedRationales)
      ? ruleIds.map((id, index) => [id, String(combinedRationales[index])])
      : [[ruleIds[0], step.rationale]]
  const rationale = [
    ...new Set(
      parts.map(([id, text]) => {
        const fallback = stripWarningSuffix(text)

        return id
          ? translateWithFallback(language, `rule.${id}.rationale`, fallback)
          : fallback
      }),
    ),
  ].join(' ')
  // A warning is translated under whichever of the step's rules defines it.
  const warnings = ruleWarningsFromStep(step).map((warning) =>
    ruleIds.reduce(
      (text, id) =>
        translateWithFallback(
          language,
          `rule.${id}.warning.${warning.code}`,
          text,
        ),
      warning.message,
    ),
  )

  if (warnings.length === 0) {
    return rationale
  }

  return `${rationale} ${translate(language, 'common.warning')}: ${warnings.join(
    ' ',
  )}`
}

export function ruleWarningsFromStep(
  step: CleaningStep,
): Array<{ code: string; message: string }> {
  const ruleWarnings = step.parameters.ruleWarnings

  return Array.isArray(ruleWarnings)
    ? ruleWarnings.filter(
        (warning): warning is { code: string; message: string } =>
          typeof warning === 'object' &&
          warning !== null &&
          'code' in warning &&
          typeof warning.code === 'string' &&
          'message' in warning &&
          typeof warning.message === 'string',
      )
    : []
}

function ruleKey(rule: CleaningRule, field: string): string {
  return `rule.${rule.id}.${field}`
}

function stripWarningSuffix(rationale: string): string {
  return rationale.split(' Warning: ')[0]
}
