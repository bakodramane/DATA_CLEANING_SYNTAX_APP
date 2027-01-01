import type { CleaningPlan, CleaningStep } from '../cleaning-plan'
import type { SurveyVariable } from '../models'
import { checkCondition, type ConditionProblem } from './checkCondition'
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
    return { status: 'none' }
  }

  const text = texts
    .map((value) =>
      typeof value === 'string' ? value.trim() : JSON.stringify(value),
    )
    .join(' | ')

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
  }

  return `Condition of step "${stepId}" requires adaptation: ${reasons[problem.code]}. No check was generated.`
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
