// What a script checks. A check is one flag-making step for each variable it
// tests, or one step for consistency and duplicate checks. Renderers record
// each one where they write its lines or its review note, so that the counts
// come from the script and not from what a language is said to support.
import {
  conditionVariables,
  stepCondition,
  unusableVariableNames,
  type CleaningPlan,
  type CleaningStep,
  type CleaningStepType,
  type ConditionProblem,
  type DuplicateCheckState,
  type TargetLanguage,
} from '../core'

export const CHECK_STATUSES = [
  'executable',
  'requires_adaptation',
  'unavailable',
] as const

export type CheckStatus = (typeof CHECK_STATUSES)[number]

export type CheckReasonCode =
  | ConditionProblem['code']
  | 'no_limits'
  | 'no_allowed_values'
  | 'no_identifier'
  | 'outlier_type'
  | 'rename_first'
  | 'not_written'

export interface CheckReason {
  code: CheckReasonCode
  variable?: string
}

export interface PlannedCheck {
  stepId: string
  stepType: CleaningStepType
  variables: string[]
}

export interface CheckCoverage extends PlannedCheck {
  status: CheckStatus
  /** Why the check is not executable. */
  reason?: CheckReason
  /**
   * The flags the script creates for this check. A check that only waits for a
   * variable to be renamed has its lines but does not count as executable.
   */
  flags: string[]
}

/** Steps that are not checks: they are never counted with them. */
export type OtherStepStatus = 'rendered' | 'example' | 'comment_only'

export interface OtherStepCoverage extends PlannedCheck {
  status: OtherStepStatus
}

export interface ScriptCoverage {
  checks: CheckCoverage[]
  otherSteps: OtherStepCoverage[]
  /** Variables the software cannot hold: the script stops until renamed. */
  unusableNames: string[]
  /**
   * Why no duplicate records are looked for, so that this never reads as none
   * found. Absent for a plan that records no key, as earlier versions made.
   */
  duplicatesNotChecked?: Exclude<DuplicateCheckState, 'included'> | 'no_step'
}

const PER_VARIABLE: CleaningStepType[] = [
  'range_check',
  'domain_check',
  'outlier_flag',
]
// A routing step flags its first variable; any other is read by its condition.
const FIRST_VARIABLE: CleaningStepType[] = [
  'structural_missing_check',
  'skip_pattern_check',
]
const PER_STEP: CleaningStepType[] = ['consistency_check', 'duplicate_id_check']

function duplicatesNotChecked({
  record,
  steps,
}: CleaningPlan): ScriptCoverage['duplicatesNotChecked'] {
  const checked = steps.some(
    (step) =>
      step.type === 'duplicate_id_check' &&
      step.parameters.checkDuplicates !== false,
  )

  if (!record || checked) {
    return undefined
  }

  return record.duplicateCheck === 'included'
    ? 'no_step'
    : record.duplicateCheck
}

const isCheck = ({ type }: CleaningStep) =>
  [...PER_VARIABLE, ...FIRST_VARIABLE, ...PER_STEP].includes(type)

export function stepChecks(step: CleaningStep): PlannedCheck[] {
  const variables = [...new Set(step.variables)]
  const entry = (own: string[]) => ({
    stepId: step.id,
    stepType: step.type,
    variables: own,
  })

  if (PER_STEP.includes(step.type)) {
    return [entry(variables)]
  }

  if (FIRST_VARIABLE.includes(step.type)) {
    return variables.slice(0, 1).map((name) => entry([name]))
  }

  return PER_VARIABLE.includes(step.type)
    ? variables.map((name) => entry([name]))
    : []
}

/** Every check of the plan, the same for all languages. */
export function plannedChecks(plan: CleaningPlan): PlannedCheck[] {
  return plan.steps.flatMap(stepChecks)
}

export type CheckCounts = Record<CheckStatus, number> & { total: number }

export function countChecks(checks: CheckCoverage[]): CheckCounts {
  const count = (status: CheckStatus) =>
    checks.filter((check) => check.status === status).length

  return {
    executable: count('executable'),
    requires_adaptation: count('requires_adaptation'),
    unavailable: count('unavailable'),
    total: checks.length,
  }
}

type Outcome = Pick<CheckCoverage, 'status' | 'reason' | 'flags'>

export interface CoverageRecorder {
  /** The script has the lines that create these flags. */
  executable: (
    step: CleaningStep,
    variable: string | undefined,
    ...flags: string[]
  ) => void
  /** The script has only a note. */
  adaptation: (
    step: CleaningStep,
    variable: string | undefined,
    reason: CheckReason,
  ) => void
  /** This language cannot do it. */
  unavailable: (
    step: CleaningStep,
    variable: string | undefined,
    reason: CheckReason,
  ) => void
  /** The step gives commands to adapt, not a finished operation. */
  example: (step: CleaningStep) => void
  /** `rendered` holds the text of each step of the plan, in plan order. */
  result: (rendered: string[]) => ScriptCoverage
}

export function createCoverage(
  plan: CleaningPlan,
  language: TargetLanguage,
): CoverageRecorder {
  const outcomes = new Map<string, Outcome>()
  const examples = new Set<CleaningStep>()
  const key = (step: CleaningStep, variable: string | undefined) =>
    `${plan.steps.indexOf(step)}|${PER_STEP.includes(step.type) ? '' : variable}`
  const variables = new Map(
    plan.variables.map((variable) => [variable.name, variable]),
  )
  const known = new Set(variables.keys())
  const software =
    language === 'spss18' ? 'SPSS' : language === 'stata14' ? 'Stata' : ''
  const unusableNames = unusableVariableNames([...known])
    .filter((unusable) => unusable.software === software)
    .map(({ variable }) => variable)
  // SPSS does not distinguish case.
  const fold = (name: string) =>
    software === 'SPSS' ? name.toLowerCase() : name
  const unusable = new Set(unusableNames.map(fold))

  // The script stops on a name it cannot hold, also one only its condition has.
  function renameFirst(step: CleaningStep, check: PlannedCheck) {
    const resolved = stepCondition(step, variables)
    const read =
      resolved.status === 'executable'
        ? conditionVariables(resolved.condition)
        : []

    return [...check.variables, ...read].find((name) =>
      unusable.has(fold(name)),
    )
  }

  return {
    executable: (step, variable, ...flags) => {
      outcomes.set(key(step, variable), { status: 'executable', flags })
    },
    adaptation: (step, variable, reason) => {
      outcomes.set(key(step, variable), {
        status: 'requires_adaptation',
        reason,
        flags: [],
      })
    },
    unavailable: (step, variable, reason) => {
      outcomes.set(key(step, variable), {
        status: 'unavailable',
        reason,
        flags: [],
      })
    },
    example: (step) => {
      examples.add(step)
    },
    result: (rendered) => ({
      checks: plan.steps.flatMap((step) =>
        stepChecks(step).map((check): CheckCoverage => {
          const variable = check.variables[0]
          const unknown =
            PER_VARIABLE.includes(step.type) && !known.has(variable)

          // A check nothing was recorded for never counts as executable.
          const outcome: Outcome = outcomes.get(key(step, variable)) ?? {
            status: 'requires_adaptation',
            reason: unknown
              ? { code: 'unknown_variable', variable }
              : { code: 'not_written' },
            flags: [],
          }
          const name =
            outcome.status === 'executable' && renameFirst(step, check)

          return {
            ...check,
            ...outcome,
            ...(name
              ? {
                  status: 'requires_adaptation',
                  reason: { code: 'rename_first', variable: name },
                }
              : {}),
          }
        }),
      ),
      otherSteps: plan.steps.flatMap((step, index) => {
        if (isCheck(step)) {
          return []
        }

        const hasCommands = rendered[index]
          .split('\n')
          .some((line) => !/^\s*($|#|\*)/.test(line))

        return [
          {
            stepId: step.id,
            stepType: step.type,
            variables: step.variables,
            status: examples.has(step)
              ? 'example'
              : hasCommands
                ? 'rendered'
                : 'comment_only',
          },
        ]
      }),
      unusableNames,
      duplicatesNotChecked: duplicatesNotChecked(plan),
    }),
  }
}
