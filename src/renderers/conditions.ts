import {
  conditionProblemMessage,
  valueKind,
  type Comparator,
  type Condition,
  type Operand,
  type StepCondition,
  type StepRequiringAdaptation,
  type SurveyVariable,
  type TargetLanguage,
} from '../core'
import { rendererComment, rendererWarning, type LanguageCode } from '../i18n'
import { quotePythonString } from './python/helpers'
import { quoteRString, rVariableReference } from './r/helpers'
import { quoteSpssString } from './spss/helpers'
import { quoteStataString } from './stata/helpers'

interface Dialect {
  reference: (name: string, dataFrameName: string) => string
  quote: (value: string) => string
  comparators: Record<Comparator, string>
  and: string
  or: string
  not: (inner: string) => string
  /** True for a missing value; for text variables also for a blank one. */
  isMissing: (reference: string, isText: boolean, textCodes: string[]) => string
}

const C_COMPARATORS: Record<Comparator, string> = {
  eq: '==',
  ne: '!=',
  lt: '<',
  le: '<=',
  gt: '>',
  ge: '>=',
}

const DIALECTS: Record<TargetLanguage, Dialect> = {
  r: {
    reference: (name, dataFrameName) => rVariableReference(dataFrameName, name),
    quote: quoteRString,
    comparators: C_COMPARATORS,
    and: '&',
    or: '|',
    not: (inner) => `!(${inner})`,
    isMissing: (x, isText) =>
      isText ? `is.na(${x}) | trimws(${x}) == ""` : `is.na(${x})`,
  },
  python: {
    reference: (name, dataFrameName) =>
      `${dataFrameName}[${quotePythonString(name)}]`,
    quote: quotePythonString,
    comparators: C_COMPARATORS,
    and: '&',
    or: '|',
    not: (inner) => `~(${inner})`,
    isMissing: (x, isText) =>
      isText
        ? `${x}.isna() | (${x}.astype(str).str.strip() == "")`
        : `${x}.isna()`,
  },
  spss18: {
    reference: (name) => name,
    quote: quoteSpssString,
    comparators: { ...C_COMPARATORS, eq: '=', ne: '<>' },
    and: 'AND',
    or: 'OR',
    not: (inner) => `NOT (${inner})`,
    // MISSING() takes numbers only (seen in PSPP), and SPSS keeps declared
    // codes as values, so a text variable is compared with them.
    isMissing: (x, isText, textCodes) =>
      isText
        ? [
            `RTRIM(${x}) = ""`,
            ...textCodes.map((code) => `${x} = ${quoteSpssString(code)}`),
          ].join(' OR ')
        : `MISSING(${x})`,
  },
  stata14: {
    reference: (name) => name,
    quote: quoteStataString,
    comparators: C_COMPARATORS,
    and: '&',
    or: '|',
    not: (inner) => `!(${inner})`,
    isMissing: (x, isText) =>
      isText ? `missing(${x}) | trim(${x}) == ""` : `missing(${x})`,
  },
}

/**
 * One translation of the typed model per language, with every part of a
 * compound condition in brackets. Missing values behave as each language treats
 * them; the three-valued flag rule is applied separately.
 */
export function translateCondition(
  condition: Condition,
  language: TargetLanguage,
  variables: ReadonlyMap<string, SurveyVariable>,
  dataFrameName = 'data',
): string {
  const dialect = DIALECTS[language]
  const reference = (name: string) => dialect.reference(name, dataFrameName)
  const operand = (value: Operand) =>
    value.kind === 'variable'
      ? reference(value.name)
      : typeof value.value === 'string'
        ? dialect.quote(value.value)
        : String(value.value)
  const compare = (
    variable: string,
    comparator: Comparator,
    right: Operand,
  ): string =>
    `${reference(variable)} ${dialect.comparators[comparator]} ${operand(right)}`
  const join = (operator: string, parts: string[]) =>
    parts.map((part) => `(${part})`).join(` ${operator} `)

  function translate(node: Condition): string {
    switch (node.op) {
      case 'and':
      case 'or':
        return join(dialect[node.op], node.args.map(translate))
      case 'not':
        return dialect.not(translate(node.arg))
      case 'compare':
        return compare(node.variable, node.comparator, node.right)
      case 'in': {
        const tests = node.values.map((value) =>
          compare(node.variable, 'eq', { kind: 'literal', value }),
        )
        return tests.length === 1 ? tests[0] : join(dialect.or, tests)
      }
      case 'between':
        return join(dialect.and, [
          compare(node.variable, 'ge', { kind: 'literal', value: node.min }),
          compare(node.variable, 'le', { kind: 'literal', value: node.max }),
        ])
      case 'is_missing': {
        const variable = variables.get(node.variable)
        return dialect.isMissing(
          reference(node.variable),
          variable !== undefined && valueKind(variable) === 'text',
          (variable?.declaredMissingCodes ?? []).flatMap(({ value }) =>
            typeof value === 'string' ? [value] : [],
          ),
        )
      }
    }
  }

  return translate(condition)
}

interface AdaptationContext {
  warnings: string[]
  requiresAdaptation: StepRequiringAdaptation[]
  commentLanguage: LanguageCode
}

// Long text is shortened in the script; the plan keeps all of it.
const COMMENT_TEXT_LIMIT = 200

/** Comment lines that stand in for a check whose condition cannot be run. */
export function renderAdaptationNote(
  context: AdaptationContext,
  stepId: string,
  result: Extract<StepCondition, { status: 'requires_adaptation' }>,
  comment: (message: string) => string,
): string[] {
  const message = conditionProblemMessage(stepId, result.problem)
  const text =
    result.text.length > COMMENT_TEXT_LIMIT
      ? `${result.text.slice(0, COMMENT_TEXT_LIMIT)}...`
      : result.text

  context.warnings.push(message)
  context.requiresAdaptation.push({
    stepId,
    text: result.text,
    problem: result.problem,
  })

  return [
    comment(rendererWarning(context.commentLanguage, message)),
    comment(
      rendererComment(context.commentLanguage, 'comment.conditionText', {
        condition: text,
      }),
    ),
  ]
}
