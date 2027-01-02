import type { CleaningPlan, CleaningStep } from '../cleaning-plan'
import {
  conditionProblemMessage,
  conditionVariables,
  stepCondition,
  stepsRequiringAdaptation,
} from '../conditions'
import { isCleaningStepType } from '../cleaning-plan'
import type { SurveyVariable, VariableType } from '../models'
import {
  isDesignVariable,
  isVariableType,
  unusableNameMessage,
  unusableVariableNames,
} from '../models'

export const VALIDATION_ISSUE_CODES = [
  'invalid_variable_name',
  'name_unusable_in_language',
  'duplicate_variable_name',
  'unsupported_variable_type',
  'invalid_cleaning_step',
  'missing_step_variable',
  'identifier_imputation',
  'record_key_imputation',
  'design_variable_imputation',
  'condition_requires_adaptation',
  'undeclared_missing_codes',
  'invalid_outlier_method_for_type',
  'structural_missing_imputation',
  'unknown_key_variable',
  'key_variable_weight',
  'key_variable_missing_codes',
] as const

export type ValidationIssueCode = (typeof VALIDATION_ISSUE_CODES)[number]

export type ValidationIssueSeverity = 'error' | 'warning'

export interface ValidationIssue {
  code: ValidationIssueCode
  severity: ValidationIssueSeverity
  message: string
  path?: string
}

export interface ValidationResult {
  valid: boolean
  issues: ValidationIssue[]
  errors: ValidationIssue[]
  warnings: ValidationIssue[]
}

const VARIABLE_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/
const OUTLIER_STEP_TYPES = new Set(['outlier_flag', 'outlier_treatment'])
const CONTINUOUS_OUTLIER_METHODS = new Set([
  'tukey',
  'tukey_fences',
  'mad',
  'mad_robust',
  'adjusted_boxplot',
  'hidiroglou_berthelot',
])
const CONTINUOUS_OUTLIER_VARIABLE_TYPES = new Set<VariableType>([
  'continuous',
  'count',
  'weight',
])

export function isValidVariableName(name: string): boolean {
  return VARIABLE_NAME_PATTERN.test(name)
}

export function validateVariableNames(
  variables: SurveyVariable[],
): ValidationIssue[] {
  return variables.flatMap((variable, index) => {
    if (isValidVariableName(variable.name)) {
      return []
    }

    return [
      {
        code: 'invalid_variable_name',
        severity: 'error',
        message: `Variable name "${variable.name}" must start with a letter or underscore and contain only letters, numbers, and underscores.`,
        path: `variables[${index}].name`,
      } satisfies ValidationIssue,
    ]
  })
}

function validateUsableNames(variables: SurveyVariable[]): ValidationIssue[] {
  return unusableVariableNames(variables.map(({ name }) => name)).map(
    (unusable) => ({
      code: 'name_unusable_in_language',
      severity: 'warning',
      message: unusableNameMessage(unusable),
      path: 'variables',
    }),
  )
}

export function validateDuplicateVariableNames(
  variables: SurveyVariable[],
): ValidationIssue[] {
  const seen = new Map<string, number>()
  const issues: ValidationIssue[] = []

  variables.forEach((variable, index) => {
    const normalizedName = normalizeVariableName(variable.name)
    const firstIndex = seen.get(normalizedName)

    if (firstIndex !== undefined) {
      issues.push({
        code: 'duplicate_variable_name',
        severity: 'error',
        message: `Variable name "${variable.name}" duplicates variables[${firstIndex}].name.`,
        path: `variables[${index}].name`,
      })
      return
    }

    seen.set(normalizedName, index)
  })

  return issues
}

export function validateCleaningPlan(plan: CleaningPlan): ValidationResult {
  const issues: ValidationIssue[] = [
    ...validateVariableNames(plan.variables),
    ...validateDuplicateVariableNames(plan.variables),
    ...validateSupportedVariableTypes(plan.variables),
    ...validateCleaningSteps(plan),
    ...validateConditions(plan),
    ...validateMissingDeclarations(plan),
    ...validateRecordKey(plan),
    ...validateRecordKeyImputation(plan),
    ...validateUsableNames(plan.variables),
  ]

  return toValidationResult(issues)
}

function validateSupportedVariableTypes(
  variables: SurveyVariable[],
): ValidationIssue[] {
  return variables.flatMap((variable, index) => {
    if (isVariableType(variable.type)) {
      return []
    }

    return [
      {
        code: 'unsupported_variable_type',
        severity: 'error',
        message: `Variable "${variable.name}" has unsupported type "${String(variable.type)}".`,
        path: `variables[${index}].type`,
      } satisfies ValidationIssue,
    ]
  })
}

function validateCleaningSteps(plan: CleaningPlan): ValidationIssue[] {
  const variablesByName = indexVariables(plan.variables)
  const issues: ValidationIssue[] = []

  plan.steps.forEach((step, index) => {
    const path = `steps[${index}]`
    const stepType = step.type
    const stepVariables = getStepVariables(step)

    if (!step.id || typeof step.id !== 'string') {
      issues.push({
        code: 'invalid_cleaning_step',
        severity: 'error',
        message: `Cleaning step at ${path} must have a non-empty unique ID.`,
        path: `${path}.id`,
      })
    }

    if (!isCleaningStepType(stepType)) {
      issues.push({
        code: 'invalid_cleaning_step',
        severity: 'error',
        message: `Cleaning step "${step.id}" has unsupported type "${String(stepType)}".`,
        path: `${path}.type`,
      })
      return
    }

    if (!Array.isArray(step.variables)) {
      issues.push({
        code: 'invalid_cleaning_step',
        severity: 'error',
        message: `Cleaning step "${step.id}" must list affected variables.`,
        path: `${path}.variables`,
      })
      return
    }

    stepVariables.forEach((variableName) => {
      const variable = variablesByName.get(normalizeVariableName(variableName))

      if (!variable) {
        issues.push({
          code: 'missing_step_variable',
          severity: 'error',
          message: `Cleaning step "${step.id}" references variable "${variableName}", but it is not present in the plan.`,
          path: `${path}.variables`,
        })
      }
    })

    const predictors = step.parameters?.predictorVariables
    const names: unknown[] = Array.isArray(predictors) ? predictors : []

    names.forEach((name) => {
      if (
        typeof name !== 'string' ||
        !variablesByName.has(normalizeVariableName(name))
      ) {
        issues.push({
          code: 'missing_step_variable',
          severity: 'error',
          message: `Cleaning step "${step.id}" references variable "${String(name)}", but it is not present in the plan.`,
          path: `${path}.parameters.predictorVariables`,
        })
      }
    })

    issues.push(
      ...validateIdentifierImputation(
        step,
        stepVariables,
        variablesByName,
        path,
      ),
    )
    issues.push(
      ...validateDesignImputation(step, stepVariables, variablesByName, path),
    )
    issues.push(
      ...validateOutlierMethod(step, stepVariables, variablesByName, path),
    )
    issues.push(...validateStructuralMissingImputation(step, path))
  })

  return issues
}

function validateIdentifierImputation(
  step: CleaningStep,
  stepVariables: string[],
  variablesByName: Map<string, SurveyVariable>,
  path: string,
): ValidationIssue[] {
  if (step.type !== 'imputation') {
    return []
  }

  return stepVariables.flatMap((variableName) => {
    const variable = variablesByName.get(normalizeVariableName(variableName))

    if (
      !variable ||
      (variable.type !== 'identifier' && variable.role !== 'identifier')
    ) {
      return []
    }

    return [
      {
        code: 'identifier_imputation',
        severity: 'error',
        message: `Cleaning step "${step.id}" requests imputation for identifier variable "${variable.name}". Identifiers must not be imputed.`,
        path: `${path}.variables`,
      } satisfies ValidationIssue,
    ]
  })
}

function validateDesignImputation(
  step: CleaningStep,
  stepVariables: string[],
  variablesByName: Map<string, SurveyVariable>,
  path: string,
): ValidationIssue[] {
  if (step.type !== 'imputation') {
    return []
  }

  return stepVariables.flatMap((variableName) => {
    const variable = variablesByName.get(normalizeVariableName(variableName))

    if (!variable || !isDesignVariable(variable)) {
      return []
    }

    return [
      {
        code: 'design_variable_imputation',
        severity: 'error',
        message: `Cleaning step "${step.id}" requests imputation for design variable "${variable.name}". Weights, strata and sampling units must not be imputed.`,
        path: `${path}.variables`,
      } satisfies ValidationIssue,
    ]
  })
}

// Any role may be part of a key; two kinds are worth a second look.
function validateRecordKey(plan: CleaningPlan): ValidationIssue[] {
  const variables = indexVariables(plan.variables)

  return (plan.record?.key ?? []).flatMap((name, index): ValidationIssue[] => {
    const path = `record.key[${index}]`
    const variable = variables.get(normalizeVariableName(name))

    if (!variable) {
      return [
        {
          code: 'unknown_key_variable',
          severity: 'error',
          message: `The record key names variable "${name}", but it is not present in the plan.`,
          path,
        },
      ]
    }

    const issues: ValidationIssue[] = []

    if (variable.role === 'weight' || variable.type === 'weight') {
      issues.push({
        code: 'key_variable_weight',
        severity: 'warning',
        message: `The record key includes the weight "${variable.name}". A weight rarely identifies a record.`,
        path,
      })
    }

    if (variable.declaredMissingCodes?.length) {
      issues.push({
        code: 'key_variable_missing_codes',
        severity: 'warning',
        message: `The record key includes "${variable.name}", which has declared missing codes. A record with such a code has no complete key.`,
        path,
      })
    }

    return issues
  })
}

function validateRecordKeyImputation(plan: CleaningPlan): ValidationIssue[] {
  const key = new Set(plan.record?.key)

  return plan.steps.flatMap((step, index) =>
    step.type === 'imputation'
      ? getStepVariables(step)
          .filter((name) => key.has(name))
          .map(
            (name): ValidationIssue => ({
              code: 'record_key_imputation',
              severity: 'error',
              message: `Cleaning step "${step.id}" requests imputation for record key variable "${name}". Key variables must not be imputed.`,
              path: `steps[${index}].variables`,
            }),
          )
      : [],
  )
}

/** Checks that will not be generated: conditions, and checks of nothing. */
function validateConditions(plan: CleaningPlan): ValidationIssue[] {
  return stepsRequiringAdaptation({
    ...plan,
    steps: plan.steps.map((step) =>
      Array.isArray(step.variables) ? step : { ...step, variables: [] },
    ),
  }).map(({ stepId, problem }) => ({
    code: 'condition_requires_adaptation',
    severity: 'warning',
    message: conditionProblemMessage(stepId, problem),
    path: `steps[${plan.steps.findIndex(({ id }) => id === stepId)}]`,
  }))
}

const READING_STEP_TYPES = new Set([
  'range_check',
  'domain_check',
  'structural_missing_check',
  'skip_pattern_check',
  'consistency_check',
  'duplicate_id_check',
  'outlier_flag',
  'outlier_treatment',
  'missingness_diagnosis',
  'imputation',
])

// A declared code that has not yet been declared is read as an ordinary value.
function validateMissingDeclarations(plan: CleaningPlan): ValidationIssue[] {
  const variables = new Map(
    plan.variables.map((variable) => [variable.name, variable]),
  )
  const declared = new Set<string>()
  const reported = new Set<string>()

  return plan.steps.flatMap((step, index) => {
    if (!Array.isArray(step.variables)) {
      return []
    }

    if (step.type === 'missing_value_declaration') {
      step.variables.forEach((name) => declared.add(name))
      return []
    }

    if (!READING_STEP_TYPES.has(step.type)) {
      return []
    }

    return readVariables(step, variables).flatMap((name) => {
      if (
        declared.has(name) ||
        reported.has(name) ||
        !variables.get(name)?.declaredMissingCodes?.length
      ) {
        return []
      }

      reported.add(name)

      return [
        {
          code: 'undeclared_missing_codes',
          severity: 'warning',
          message: `Cleaning step "${step.id}" reads variable "${name}" before its missing codes are declared.`,
          path: `steps[${index}]`,
        } satisfies ValidationIssue,
      ]
    })
  })
}

function readVariables(
  step: CleaningStep,
  variables: Map<string, SurveyVariable>,
): string[] {
  const names = [...getStepVariables(step)]
  const result = stepCondition(step, variables)

  if (result.status === 'executable') {
    names.push(...conditionVariables(result.condition))
  }

  if (step.type === 'imputation') {
    const predictors = toStringArray(step.parameters.predictorVariables)
    names.push(
      ...(predictors.length > 0
        ? predictors
        : [...variables.values()]
            .filter(
              (variable) =>
                !['identifier', 'psu', 'stratum', 'metadata'].includes(
                  variable.role,
                ),
            )
            .map((variable) => variable.name)),
    )
  }

  return [...new Set(names)]
}

function validateOutlierMethod(
  step: CleaningStep,
  stepVariables: string[],
  variablesByName: Map<string, SurveyVariable>,
  path: string,
): ValidationIssue[] {
  if (!OUTLIER_STEP_TYPES.has(step.type)) {
    return []
  }

  const method = normalizeMethodName(
    step.parameters.method ?? step.parameters.outlierMethod,
  )

  if (!method || !CONTINUOUS_OUTLIER_METHODS.has(method)) {
    return []
  }

  return stepVariables.flatMap((variableName) => {
    const variable = variablesByName.get(normalizeVariableName(variableName))

    if (!variable || CONTINUOUS_OUTLIER_VARIABLE_TYPES.has(variable.type)) {
      return []
    }

    return [
      {
        code: 'invalid_outlier_method_for_type',
        severity: 'error',
        message: `Cleaning step "${step.id}" applies ${method} outlier detection to "${variable.name}", but continuous outlier methods are only valid for continuous, count, or weight variables.`,
        path: `${path}.parameters.method`,
      } satisfies ValidationIssue,
    ]
  })
}

function validateStructuralMissingImputation(
  step: CleaningStep,
  path: string,
): ValidationIssue[] {
  if (
    step.type !== 'imputation' ||
    !selectsStructuralMissing(step.parameters)
  ) {
    return []
  }

  return [
    {
      code: 'structural_missing_imputation',
      severity: 'error',
      message: `Cleaning step "${step.id}" selects structural missing values for imputation. Structural missing values must be protected.`,
      path: `${path}.parameters`,
    },
  ]
}

function getStepVariables(step: CleaningStep): string[] {
  return Array.isArray(step.variables)
    ? step.variables.filter(
        (variable): variable is string => typeof variable === 'string',
      )
    : []
}

function indexVariables(
  variables: SurveyVariable[],
): Map<string, SurveyVariable> {
  return new Map(
    variables.map((variable) => [
      normalizeVariableName(variable.name),
      variable,
    ]),
  )
}

function normalizeVariableName(name: string): string {
  return name.trim().toLowerCase()
}

function normalizeMethodName(value: unknown): string | undefined {
  return typeof value === 'string'
    ? value.trim().toLowerCase().replaceAll(' ', '_').replaceAll('-', '_')
    : undefined
}

function selectsStructuralMissing(
  parameters: Record<string, unknown>,
): boolean {
  if (
    parameters.includeStructuralMissing === true ||
    parameters.imputeStructuralMissing === true ||
    parameters.imputesStructuralMissing === true
  ) {
    return true
  }

  const selectedMissingness = [
    parameters.targetMissingness,
    parameters.missingnessTypes,
    parameters.missingValueTypes,
    parameters.selectedMissingness,
  ].flatMap(toStringArray)

  return selectedMissingness.some((value) =>
    ['structural', 'structural_missing', 'all'].includes(
      value.trim().toLowerCase(),
    ),
  )
}

function toStringArray(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value]
  }

  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string')
  }

  return []
}

function toValidationResult(issues: ValidationIssue[]): ValidationResult {
  const errors = issues.filter((issue) => issue.severity === 'error')
  const warnings = issues.filter((issue) => issue.severity === 'warning')

  return {
    valid: errors.length === 0,
    issues,
    errors,
    warnings,
  }
}
