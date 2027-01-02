import {
  conditionProblemMessage,
  type Comparator,
  type Condition,
  type Operand,
  type StepCondition,
  type StepRequiringAdaptation,
  type TargetLanguage,
} from '../core'
import { rendererComment, rendererWarning, type LanguageCode } from '../i18n'
import { joinTests, type MissingTests } from './missingness'
import { quotePythonString } from './python/helpers'
import { quoteRString, rVariableReference } from './r/helpers'
import { quoteSpssString } from './spss/helpers'
import { quoteStataExpression } from './stata/helpers'

interface Dialect {
  reference: (name: string, dataFrameName: string) => string
  quote: (value: string) => string
  comparators: Record<Comparator, string>
}

const C_COMPARATORS: Record<Comparator, string> = {
  eq: '==',
  ne: '!=',
  lt: '<',
  le: '<=',
  gt: '>',
  ge: '>=',
}

const OPPOSITE: Record<Comparator, Comparator> = {
  eq: 'ne',
  ne: 'eq',
  lt: 'ge',
  ge: 'lt',
  gt: 'le',
  le: 'gt',
}

const DIALECTS: Record<TargetLanguage, Dialect> = {
  r: {
    reference: (name, dataFrameName) => rVariableReference(dataFrameName, name),
    quote: quoteRString,
    comparators: C_COMPARATORS,
  },
  python: {
    reference: (name, dataFrameName) =>
      `${dataFrameName}[${quotePythonString(name)}]`,
    quote: quotePythonString,
    comparators: C_COMPARATORS,
  },
  spss18: {
    reference: (name) => name,
    quote: quoteSpssString,
    comparators: { ...C_COMPARATORS, eq: '=', ne: '<>' },
  },
  stata14: {
    reference: (name) => name,
    quote: quoteStataExpression,
    comparators: C_COMPARATORS,
  },
}

/**
 * The records for which a condition is certainly true, or certainly false
 * (`outcome`), from the values present. Both are two-valued, and no language
 * negation of a comparison is used: a missing value satisfies neither.
 */
export function translateCondition(
  condition: Condition,
  outcome: boolean,
  language: TargetLanguage,
  tests: MissingTests,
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
    `${reference(variable)} ${dialect.comparators[outcome ? comparator : OPPOSITE[comparator]]} ${operand(right)}`
  const all = (parts: string[]) => joinTests(language, 'and', parts)
  const any = (parts: string[]) => joinTests(language, 'or', parts)

  function translate(node: Condition, wanted: boolean): string {
    switch (node.op) {
      case 'and':
      case 'or': {
        const parts = node.args.map((arg) => translate(arg, wanted))
        // A false "and" needs one false part; a false "or" needs all of them.
        return (node.op === 'and') === wanted ? all(parts) : any(parts)
      }
      case 'not':
        return translate(node.arg, !wanted)
      case 'is_missing':
        return wanted
          ? tests.missing(node.variable)
          : tests.present(node.variable)
      default:
        break
    }

    // Comparisons follow `outcome`, so restate the node for the wanted side.
    return translateCondition(node, wanted, language, tests, dataFrameName)
  }

  switch (condition.op) {
    case 'compare':
      return all([
        tests.present(condition.variable),
        ...(condition.right.kind === 'variable'
          ? [tests.present(condition.right.name)]
          : []),
        compare(condition.variable, condition.comparator, condition.right),
      ])
    case 'in': {
      const parts = condition.values.map((value) =>
        compare(condition.variable, 'eq', { kind: 'literal', value }),
      )

      return all([
        tests.present(condition.variable),
        ...(outcome ? [any(parts)] : parts),
      ])
    }
    case 'between': {
      const parts = [
        compare(condition.variable, 'ge', {
          kind: 'literal',
          value: condition.min,
        }),
        compare(condition.variable, 'le', {
          kind: 'literal',
          value: condition.max,
        }),
      ]

      return all([
        tests.present(condition.variable),
        outcome ? all(parts) : any(parts),
      ])
    }
    default:
      return translate(condition, outcome)
  }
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
    ...(text
      ? [
          comment(
            rendererComment(context.commentLanguage, 'comment.conditionText', {
              condition: text,
            }),
          ),
        ]
      : []),
  ]
}
