import type { SurveyVariable } from '../models'
import type { Condition, Literal } from './condition'

export type ConditionProblemCode =
  | 'unparsed'
  | 'unknown_variable'
  | 'type_mismatch'
  | 'declared_missing_code'
  | 'no_condition'
  | 'length_not_tested'
  | 'limits_not_numeric'
  | 'unsupported_method'
  | 'unsafe_text'
  | 'several_conditions'
  /** A variable an analyst's rule was saved with no longer exists. */
  | 'variable_removed'
  /** A renamed variable whose name cannot be written in a condition. */
  | 'name_not_writable'

export interface ConditionProblem {
  code: ConditionProblemCode
  variable?: string
}

export type ValueKind = 'number' | 'text' | 'either' | 'none'

// Quotes, backslashes, macro characters and control characters cannot be
// written safely in a string literal of all four languages.
// eslint-disable-next-line no-control-regex
const UNSAFE_TEXT = /["`$\\\u0000-\u001f\u007f-\u009f\u2028\u2029]/

const SAFE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

/** Which literals a variable can be compared with, from its metadata. */
export function valueKind(variable: SurveyVariable): ValueKind {
  if (variable.type === 'date' || variable.type === 'time') {
    return 'none'
  }

  if (variable.type === 'string') {
    return 'text'
  }

  if (['continuous', 'count', 'weight'].includes(variable.type)) {
    return 'number'
  }

  const labels = variable.valueLabels ?? []

  if (labels.some((label) => typeof label.value === 'string')) {
    return 'text'
  }

  if (labels.length > 0) {
    return 'number'
  }

  return /str|char|text/i.test(variable.storageType ?? '') ? 'text' : 'either'
}

/** The first reason why a parsed condition cannot be executed, if any. */
export function checkCondition(
  condition: Condition,
  variables: ReadonlyMap<string, SurveyVariable>,
): ConditionProblem | undefined {
  if (condition.op === 'not') {
    return checkCondition(condition.arg, variables)
  }

  if (condition.op === 'and' || condition.op === 'or') {
    return condition.args
      .map((arg) => checkCondition(arg, variables))
      .find(Boolean)
  }

  const variable = variables.get(condition.variable)

  if (!variable || !SAFE_NAME.test(variable.name)) {
    return { code: 'unknown_variable', variable: condition.variable }
  }

  const mismatch: ConditionProblem = {
    code: 'type_mismatch',
    variable: variable.name,
  }
  const kind = valueKind(variable)

  switch (condition.op) {
    case 'is_missing':
      return undefined
    case 'between':
      return kind === 'text' || kind === 'none'
        ? mismatch
        : declaredCodeProblem(
            variable,
            (code) => code >= condition.min && code <= condition.max,
          )
    case 'in':
      return condition.values
        .map((value) => checkLiteral(variable, value, false))
        .find(Boolean)
    case 'compare': {
      const ordering = !['eq', 'ne'].includes(condition.comparator)

      if (condition.right.kind === 'literal') {
        return checkLiteral(variable, condition.right.value, ordering)
      }

      const other = variables.get(condition.right.name)

      if (!other || !SAFE_NAME.test(other.name)) {
        return { code: 'unknown_variable', variable: condition.right.name }
      }

      const otherKind = valueKind(other)
      const kinds = [kind, otherKind]

      return kinds.includes('none') ||
        (kinds.includes('text') && kinds.includes('number')) ||
        (ordering && kinds.includes('text'))
        ? mismatch
        : undefined
    }
  }
}

function checkLiteral(
  variable: SurveyVariable,
  value: Literal,
  ordering: boolean,
): ConditionProblem | undefined {
  const kind = valueKind(variable)
  const isText = typeof value === 'string'

  if (
    kind === 'none' ||
    (isText && (kind === 'number' || ordering)) ||
    (!isText && kind === 'text')
  ) {
    return { code: 'type_mismatch', variable: variable.name }
  }

  if (isText && UNSAFE_TEXT.test(value)) {
    return { code: 'unsafe_text', variable: variable.name }
  }

  return variable.declaredMissingCodes?.some(
    (missing) => String(missing.value) === String(value),
  )
    ? { code: 'declared_missing_code', variable: variable.name }
    : undefined
}

function declaredCodeProblem(
  variable: SurveyVariable,
  matches: (code: number) => boolean,
): ConditionProblem | undefined {
  return variable.declaredMissingCodes?.some(
    (missing) => typeof missing.value === 'number' && matches(missing.value),
  )
    ? { code: 'declared_missing_code', variable: variable.name }
    : undefined
}
