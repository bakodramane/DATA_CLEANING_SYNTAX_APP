import type {
  CleaningPlan,
  CleaningStep,
  CleaningStepType,
  SurveyVariable,
  VariableValue,
  VariableType,
} from '../core'
import {
  missingnessVariables,
  unusableNameMessage,
  unusableVariableNames,
  type Condition,
} from '../core'
import { joinTests, type MissingTests } from './missingness'
import type { TargetLanguage, UnusableName } from '../core/models'
import { rendererComment, rendererWarning, type LanguageCode } from '../i18n'
import {
  DOCUMENTED_RENDERER_STEP_TYPES,
  getRendererCapability,
} from './capabilities'
import { countChecks, type ScriptCoverage } from './coverage'
import type { UnsupportedRenderedStep } from './types'

export const MVP_RENDERED_STEP_TYPES = new Set<CleaningStepType>(
  DOCUMENTED_RENDERER_STEP_TYPES.filter((stepType) =>
    ['spss18', 'stata14', 'r', 'python'].some(
      (language) =>
        getRendererCapability(stepType, language as TargetLanguage).status !==
        'unsupported',
    ),
  ),
)

export const IMPUTABLE_VARIABLE_TYPES = new Set<VariableType>([
  'continuous',
  'count',
  'binary',
  'nominal',
  'ordinal',
  'weight',
])

export function indexVariables(
  variables: SurveyVariable[],
): Map<string, SurveyVariable> {
  return new Map(variables.map((variable) => [variable.name, variable]))
}

export function findStepVariables(
  step: CleaningStep,
  variablesByName: Map<string, SurveyVariable>,
): SurveyVariable[] {
  return unique(step.variables).flatMap((variableName) => {
    const variable = variablesByName.get(variableName)
    return variable ? [variable] : []
  })
}

export function formatGeneratedAt(generatedAt?: Date | string): string {
  if (generatedAt instanceof Date) {
    return generatedAt.toISOString()
  }

  return generatedAt ?? new Date().toISOString()
}

export function makeScriptFilename(
  plan: CleaningPlan,
  suffix: string,
  extension: string,
): string {
  const slug = plan.metadata.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `${slug || plan.id}-${suffix}.${extension}`
}

/** Header line naming the project revision, for plans that carry one. */
export function renderRevisionLine(
  plan: CleaningPlan,
  language: LanguageCode,
): string[] {
  const { projectRevision, contentFingerprint } = plan.metadata

  return projectRevision === undefined
    ? []
    : [
        rendererComment(language, 'title.revision', {
          revision: projectRevision,
          content: contentFingerprint ?? '',
        }),
      ]
}

export function formatCitationKeys(citationKeys: string[]): string {
  return citationKeys.length > 0 ? citationKeys.join(', ') : 'None provided'
}

export function normalizeMethodName(value: unknown): string | undefined {
  return typeof value === 'string'
    ? value.trim().toLowerCase().replaceAll(' ', '_').replaceAll('-', '_')
    : undefined
}

export function numberParameter(
  step: CleaningStep,
  name: string,
): number | undefined {
  const value = step.parameters[name]
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export function numberOrStringParameter(
  step: CleaningStep,
  name: string,
): number | string | undefined {
  const value = step.parameters[name]
  return typeof value === 'number' || typeof value === 'string'
    ? value
    : undefined
}

export function stringParameter(
  step: CleaningStep,
  names: string | string[],
): string | undefined {
  const parameterNames = Array.isArray(names) ? names : [names]

  for (const name of parameterNames) {
    const value = step.parameters[name]

    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim()
    }
  }

  return undefined
}

export function stringArrayParameter(
  step: CleaningStep,
  name: string,
): string[] {
  const value = step.parameters[name]
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : []
}

export function variableValueArrayParameter(
  step: CleaningStep,
  name: string,
): VariableValue[] {
  const value = step.parameters[name]
  return Array.isArray(value)
    ? value.filter(
        (item): item is VariableValue =>
          item === null ||
          typeof item === 'string' ||
          typeof item === 'number' ||
          typeof item === 'boolean',
      )
    : []
}

export function allowedDomainValues(
  step: CleaningStep,
  variable: SurveyVariable,
): VariableValue[] {
  const explicitValues = variableValueArrayParameter(step, 'allowedValues')

  if (explicitValues.length > 0) {
    return explicitValues
  }

  return [
    ...(variable.valueLabels?.map((label) => label.value) ?? []),
    ...(variable.declaredMissingCodes?.map(
      (missingCode) => missingCode.value,
    ) ?? []),
  ]
}

export function isContinuousOutlierVariable(variable: SurveyVariable): boolean {
  return variable.type === 'continuous' || variable.type === 'count'
}

export function isIdentifierVariable(variable: SurveyVariable): boolean {
  return variable.type === 'identifier' || variable.role === 'identifier'
}

export function canImputeVariable(variable: SurveyVariable): boolean {
  return (
    !isIdentifierVariable(variable) &&
    IMPUTABLE_VARIABLE_TYPES.has(variable.type)
  )
}

export function selectsStructuralMissing(
  parameters: Record<string, unknown>,
): boolean {
  if (
    parameters.includeStructuralMissing === true ||
    parameters.imputeStructuralMissing === true ||
    parameters.imputesStructuralMissing === true
  ) {
    return true
  }

  return [
    parameters.targetMissingness,
    parameters.missingnessTypes,
    parameters.missingValueTypes,
    parameters.selectedMissingness,
  ]
    .flatMap((value) => {
      if (typeof value === 'string') {
        return [value]
      }

      if (Array.isArray(value)) {
        return value.filter((item): item is string => typeof item === 'string')
      }

      return []
    })
    .some((value) =>
      ['structural', 'structural_missing', 'all'].includes(
        value.trim().toLowerCase(),
      ),
    )
}

export function stepFlagName(step: CleaningStep, suffix: string): string {
  return `flag_${step.id}_${suffix}`
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

export function isStataExtendedMissingValue(value: VariableValue): boolean {
  return typeof value === 'string' && /^\.[a-z]$/i.test(value.trim())
}

export function unique(values: string[]): string[] {
  return [...new Set(values)]
}

export function defaultImputationPredictors(
  variablesByName: Map<string, SurveyVariable>,
  step: CleaningStep,
): string[] {
  const explicitPredictors = stringArrayParameter(step, 'predictorVariables')

  // Names are written into code as they are, so only plan variables pass.
  if (explicitPredictors.length > 0) {
    return explicitPredictors.filter((name) => variablesByName.has(name))
  }

  return [...variablesByName.values()]
    .filter(
      (variable) =>
        !['identifier', 'psu', 'stratum', 'metadata'].includes(variable.role) &&
        canImputeVariable(variable),
    )
    .map((variable) => variable.name)
}

export function createUnsupportedStep(
  step: CleaningStep,
  rendererName: string,
): UnsupportedRenderedStep {
  return {
    id: step.id,
    type: step.type,
    reason: `Step type "${step.type}" is not yet supported by the current ${rendererName} renderer.`,
  }
}

/** Warns, in the script and the result, about names the software cannot hold. */
export function renderUnusableNames(
  plan: CleaningPlan,
  context: { warnings: string[]; commentLanguage: LanguageCode },
  software: UnusableName['software'],
  comment: (message: string) => string,
): string {
  return unusableVariableNames(plan.variables.map(({ name }) => name))
    .filter((unusable) => unusable.software === software)
    .map((unusable) => {
      const message = unusableNameMessage(unusable)
      context.warnings.push(message)
      return comment(rendererWarning(context.commentLanguage, message))
    })
    .join('\n')
}

/** Header lines: nothing has been run, and what this script checks. */
export function renderScriptStatus(
  coverage: ScriptCoverage,
  target: TargetLanguage,
  language: LanguageCode,
  comment: (message: string) => string,
  build?: string,
): string {
  const counts = countChecks(coverage.checks)
  const name = { spss18: 'SPSS', stata14: 'Stata', r: 'R', python: 'Python' }

  return [
    rendererComment(language, 'status.notRun'),
    rendererComment(language, 'status.total', { total: counts.total }),
    rendererComment(language, 'status.executable', {
      executable: counts.executable,
    }),
    rendererComment(language, 'status.adaptation', {
      adaptation: counts.requires_adaptation,
    }),
    rendererComment(language, 'status.unavailable', {
      unavailable: counts.unavailable,
      language: name[target],
    }),
    ...(coverage.duplicatesNotChecked
      ? [
          rendererComment(
            language,
            `status.duplicates.${coverage.duplicatesNotChecked}`,
          ),
        ]
      : []),
    ...(build ? [rendererComment(language, 'status.build', { build })] : []),
  ]
    .map(comment)
    .join('\n')
}

/** Header lines that say how to read the flags. */
export function renderFlagGuide(
  language: LanguageCode,
  countTest: string,
  comment: (message: string) => string,
): string {
  return [
    rendererComment(language, 'flags.values'),
    rendererComment(language, 'flags.count', { test: countTest }),
    rendererComment(language, 'flags.indicators'),
    rendererComment(language, 'flags.required'),
  ]
    .map(comment)
    .join('\n')
}

/** Indicators are made unless the plan switches them off (U3). */
export function createsIndicators(step: CleaningStep): boolean {
  return (
    step.parameters.createIndicators !== false &&
    step.parameters.createIndicatorVariables !== false
  )
}

/**
 * True when a variable the condition needs is missing. A variable that is only
 * tested for missingness is never a reason for a missing flag.
 */
export function unassessed(
  context: { tests: MissingTests },
  language: TargetLanguage,
  condition: Condition,
): string | undefined {
  const needed = missingnessVariables(condition)

  return needed.length > 0
    ? joinTests(language, 'or', needed.map(context.tests.missing))
    : undefined
}

const IMPLEMENTED_IMPUTATION = [
  'mice_pmm',
  'logistic_mice',
  'multinomial_mice',
  'ordinal_mice',
  'mice',
  'pmm',
]

/** Says so when the method the plan names is not the one the script runs. */
export function substitutedImputation(
  step: CleaningStep,
  run: string,
): string | undefined {
  const method = normalizeMethodName(step.parameters.method)

  // Plan text goes into a comment, so only plain characters are kept.
  return method && !IMPLEMENTED_IMPUTATION.includes(method)
    ? `Imputation method "${method.replace(/[^a-z0-9_]/g, '')}" is not implemented; ${run} is run instead.`
    : undefined
}
