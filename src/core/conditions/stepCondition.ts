import type { CleaningPlan, CleaningStep } from '../cleaning-plan'
import type { SurveyVariable } from '../models'
import {
  checkCondition,
  valueKind,
  type ConditionProblem,
} from './checkCondition'
import type { Condition } from './condition'
import { parseCondition } from './parseCondition'

export const CONDITION_STEP_TYPES = [
  'structural_missing_check',
  'skip_pattern_check',
  'consistency_check',
] as const

const CONDITION_PARAMETERS = [
  'condition',
  'expression',
  'invalidCondition',
  'checkExpression',
  'logicalCondition',
]

export type StepCondition =
  | { status: 'none' }
  | { status: 'executable'; text: string; condition: Condition }
  | { status: 'requires_adaptation'; text: string; problem: ConditionProblem }

export interface StepRequiringAdaptation {
  stepId: string
  text: string
  problem: ConditionProblem
}

/**
 * The condition of a step: the first condition parameter of the step, otherwise
 * the structural rules or skip pattern of its first variable.
 */
export function stepCondition(
  step: CleaningStep,
  variables: ReadonlyMap<string, SurveyVariable>,
): StepCondition {
  if (!(CONDITION_STEP_TYPES as readonly string[]).includes(step.type)) {
    return { status: 'none' }
  }

  const values: unknown[] = CONDITION_PARAMETERS.map(
    (name) => step.parameters[name],
  ).filter((value) => value !== undefined && value !== null)
  const parameter = values.find(
    (value) => typeof value !== 'string' || value.trim() !== '',
  )
  const texts =
    parameter !== undefined
      ? [parameter]
      : variableConditions(step, variables.get(step.variables[0]))

  if (texts.length === 0) {
    // A consistency check without a condition tests nothing.
    return step.type === 'consistency_check'
      ? adaptation('', { code: 'no_condition' })
      : { status: 'none' }
  }

  const text = texts
    .map((value) =>
      typeof value === 'string' ? value.trim() : JSON.stringify(value),
    )
    .join(' | ')
  // An analyst's rule that no longer fits its variables is never run, even if
  // another variable now carries the old name.
  const stale = step.parameters.unavailable as ConditionProblem | undefined

  if (stale) {
    return adaptation(text, {
      code:
        stale.code === 'name_not_writable'
          ? 'name_not_writable'
          : 'variable_removed',
      variable: String(stale.variable ?? ''),
    })
  }

  if (texts.length > 1) {
    return adaptation(text, { code: 'several_conditions' })
  }

  const condition =
    typeof texts[0] === 'string' ? parseCondition(texts[0]) : undefined

  if (!condition) {
    return adaptation(text, { code: 'unparsed' })
  }

  const problem = checkCondition(condition, variables)

  return problem
    ? adaptation(text, problem)
    : { status: 'executable', text, condition }
}

export function stepsRequiringAdaptation(
  plan: CleaningPlan,
): StepRequiringAdaptation[] {
  const variables = new Map(
    plan.variables.map((variable) => [variable.name, variable]),
  )

  return plan.steps.flatMap((step) => {
    const untested = untestedChecks(step, variables).map((problem) => ({
      stepId: step.id,
      text: '',
      problem,
    }))

    if (untested.length > 0) {
      return untested
    }

    const result = stepCondition(step, variables)

    return result.status === 'requires_adaptation'
      ? [{ stepId: step.id, text: result.text, problem: result.problem }]
      : []
  })
}

export function conditionProblemMessage(
  stepId: string,
  problem: ConditionProblem,
): string {
  const variable = problem.variable ?? ''
  const reasons: Record<ConditionProblem['code'], string> = {
    unparsed: 'the text is not a supported condition',
    unknown_variable: `variable "${variable}" is not in the plan`,
    type_mismatch: `variable "${variable}" is compared in a way that does not fit its type`,
    declared_missing_code: `it tests a declared missing code of "${variable}"`,
    unsafe_text: `a quoted value compared with "${variable}" contains unsupported characters`,
    several_conditions: 'the variable has several different conditions',
    no_condition: 'no condition is given',
    length_not_tested: `the text length of "${variable}" is not tested`,
    limits_not_numeric: `the limits of "${variable}" can only be tested on numbers`,
    unsupported_method: `the outlier method for "${variable}" is not supported`,
    variable_removed: `variable "${variable}" was removed after the rule was saved`,
    name_not_writable: `the new name of "${variable}" cannot be written in a condition`,
  }
  const subject = [
    'length_not_tested',
    'limits_not_numeric',
    'unsupported_method',
  ].includes(problem.code)
    ? 'Step'
    : 'Condition of step'

  return `${subject} "${stepId}" requires adaptation: ${reasons[problem.code]}. No check was generated.`
}

const OUTLIER_METHODS = ['tukey', 'tukey_fences', 'mad', 'mad_robust']

/**
 * Range and outlier steps that would test nothing, or not what they say, for
 * one of their variables.
 */
export function untestedChecks(
  step: CleaningStep,
  variables: ReadonlyMap<string, SurveyVariable>,
): ConditionProblem[] {
  if (step.type !== 'range_check' && step.type !== 'outlier_flag') {
    return []
  }

  return step.variables.flatMap((name): ConditionProblem[] => {
    const variable = variables.get(name)

    if (!variable) {
      return []
    }

    if (step.type === 'outlier_flag') {
      const method = String(step.parameters.method ?? 'tukey')
        .trim()
        .toLowerCase()
        .replaceAll(' ', '_')
        .replaceAll('-', '_')

      return OUTLIER_METHODS.includes(method)
        ? []
        : [{ code: 'unsupported_method', variable: name }]
    }

    if (step.parameters.checkStringLength === true) {
      return [{ code: 'length_not_tested', variable: name }]
    }

    const limits = [
      step.parameters.min ?? variable.validRange?.min,
      step.parameters.max ?? variable.validRange?.max,
    ].filter((limit) => limit !== undefined && limit !== null)

    return valueKind(variable) === 'text' ||
      limits.some((limit) => typeof limit !== 'number')
      ? [{ code: 'limits_not_numeric', variable: name }]
      : []
  })
}

function adaptation(text: string, problem: ConditionProblem): StepCondition {
  return { status: 'requires_adaptation', text, problem }
}

function variableConditions(
  step: CleaningStep,
  variable: SurveyVariable | undefined,
): unknown[] {
  const entries: Array<{ condition?: unknown }> =
    step.type === 'structural_missing_check'
      ? (variable?.structuralMissingRules ?? [])
      : step.type === 'skip_pattern_check'
        ? (variable?.skipPatternDependencies ?? [])
        : []

  return [
    ...new Set(
      entries
        .map((entry) => entry.condition)
        .filter((condition) => Boolean(condition)),
    ),
  ]
}
