import type {
  CleaningPlan,
  CleaningStep,
  SurveyVariable,
  VariableValue,
  StepRequiringAdaptation,
} from '../../core'
import { isDesignVariable, stepCondition, valueKind } from '../../core'
import { renderAdaptationNote, translateCondition } from '../conditions'
import {
  createOutputNames,
  renderOutputNames,
  type OutputNames,
} from '../outputNames'
import { rendererComment, rendererWarning, type LanguageCode } from '../../i18n'
import {
  allowedDomainValues,
  canImputeVariable,
  createUnsupportedStep,
  findStepVariables,
  indexVariables,
  isContinuousOutlierVariable,
  isIdentifierVariable,
  MVP_RENDERED_STEP_TYPES,
  normalizeMethodName,
  numberOrStringParameter,
  numberParameter,
  selectsStructuralMissing,
  renderUnusableNames,
} from '../helpers'
import type {
  RenderedScript,
  RenderOptions,
  UnsupportedRenderedStep,
} from '../types'
import {
  formatSpssList,
  formatSpssValue,
  makeSpssFilename,
  quoteSpssString,
  renderSpssStepComment,
  renderSpssTitleBlock,
  spssComment,
  spssFlagLabel,
  spssVariableLabel,
} from './helpers'

interface RenderContext {
  variablesByName: Map<string, SurveyVariable>
  warnings: string[]
  unsupportedSteps: UnsupportedRenderedStep[]
  requiresAdaptation: StepRequiringAdaptation[]
  commentLanguage: LanguageCode
  names: OutputNames
}

export function renderSpssScript(
  cleaningPlan: CleaningPlan,
  options: RenderOptions = {},
): RenderedScript {
  const context: RenderContext = {
    variablesByName: indexVariables(cleaningPlan.variables),
    warnings: [],
    unsupportedSteps: [],
    requiresAdaptation: [],
    commentLanguage: options.language ?? 'en',
    names: createOutputNames(cleaningPlan),
  }

  const body = cleaningPlan.steps.map((step) => renderStep(step, context))
  const sections = [
    renderSpssTitleBlock(
      cleaningPlan,
      options.generatedAt,
      context.commentLanguage,
    ),
    renderUnusableNames(cleaningPlan, context, 'SPSS', spssComment),
    renderOutputNames(context.names, context.commentLanguage, spssComment),
    ...body,
  ]

  return {
    language: 'spss18',
    filename: options.filename ?? makeSpssFilename(cleaningPlan),
    content: `${sections.filter(Boolean).join('\n\n')}\n`,
    warnings: context.warnings,
    unsupportedSteps: context.unsupportedSteps,
    requiresAdaptation: context.requiresAdaptation,
  }
}

function renderStep(step: CleaningStep, context: RenderContext): string {
  if (!MVP_RENDERED_STEP_TYPES.has(step.type)) {
    return renderUnsupportedStep(step, context)
  }

  switch (step.type) {
    case 'variable_label':
      return renderVariableLabels(step, context)
    case 'value_label':
      return renderValueLabels(step, context)
    case 'missing_value_declaration':
      return renderMissingValueDeclarations(step, context)
    case 'range_check':
      return renderRangeCheck(step, context)
    case 'domain_check':
      return renderDomainCheck(step, context)
    case 'structural_missing_check':
      return renderStructuralMissingCheck(step, context)
    case 'skip_pattern_check':
      return renderSkipPatternCheck(step, context)
    case 'consistency_check':
      return renderConsistencyCheck(step, context)
    case 'duplicate_id_check':
      return renderDuplicateIdCheck(step, context)
    case 'outlier_flag':
      return renderOutlierFlag(step, context)
    case 'missingness_diagnosis':
      return renderMissingnessDiagnosis(step, context)
    case 'imputation':
      return renderImputation(step, context)
    case 'audit_log':
      return renderAuditLog(step, context)
    case 'summary_report':
      return renderSummaryReport(step, context)
    default:
      return renderUnsupportedStep(step, context)
  }
}

function renderUnsupportedStep(
  step: CleaningStep,
  context: RenderContext,
): string {
  const unsupportedStep = createUnsupportedStep(step, 'SPSS v18')
  context.unsupportedSteps.push(unsupportedStep)
  context.warnings.push(`Step "${step.id}": ${unsupportedStep.reason}`)

  return [
    renderSpssStepComment(step, context.commentLanguage),
    spssComment(
      rendererWarning(context.commentLanguage, unsupportedStep.reason),
    ),
  ].join('\n')
}

function renderVariableLabels(
  step: CleaningStep,
  context: RenderContext,
): string {
  return [
    renderSpssStepComment(step, context.commentLanguage),
    ...findStepVariables(step, context.variablesByName).map(spssVariableLabel),
  ].join('\n')
}

function renderValueLabels(step: CleaningStep, context: RenderContext): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    if (!variable.valueLabels || variable.valueLabels.length === 0) {
      const message = `Variable "${variable.name}" has no value labels to render.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    lines.push(
      `VALUE LABELS ${variable.name}`,
      ...variable.valueLabels.map(
        (label) =>
          `  ${formatSpssValue(label.value)} ${quoteSpssString(label.label)}`,
      ),
      '.',
    )
  })

  return lines.join('\n')
}

function renderMissingValueDeclarations(
  step: CleaningStep,
  context: RenderContext,
): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const missingCodes = variable.declaredMissingCodes ?? []

    if (missingCodes.length === 0) {
      const message = `Variable "${variable.name}" has no declared missing codes to render.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    const values = missingCodes.map((missingCode) => missingCode.value)
    const declaration = spssMissingDeclaration(variable, values)
    const isText = isTextVariable(variable)
    lines.push(
      spssComment(
        rendererComment(
          context.commentLanguage,
          'comment.declaredMissingCodes',
          {
            variable: variable.name,
            values: formatSpssList(values),
          },
        ),
      ),
    )

    if (declaration) {
      lines.push(
        spssComment(
          rendererComment(
            context.commentLanguage,
            'comment.spssMissingPreserve',
          ),
        ),
        `MISSING VALUES ${variable.name} (${declaration}).`,
      )
      return
    }

    lines.push(
      spssComment(
        rendererComment(context.commentLanguage, 'comment.spssMissingRecoded', {
          variable: variable.name,
          values: formatSpssList(values),
          target: isText
            ? rendererComment(context.commentLanguage, 'comment.spssBlank')
            : 'SYSMIS',
        }),
      ),
      `RECODE ${variable.name} (${formatSpssList(values)}=${isText ? '""' : 'SYSMIS'}).`,
      'EXECUTE.',
    )
  })

  return lines.join('\n')
}

function isTextVariable(variable: SurveyVariable): boolean {
  return valueKind(variable) === 'text'
}

// MISSING() takes numbers only (seen in PSPP).
function spssPresent(variable: SurveyVariable): string {
  return isTextVariable(variable)
    ? `RTRIM(${variable.name}) <> ""`
    : `NOT MISSING(${variable.name})`
}

/**
 * The contents of MISSING VALUES, which takes three values, or one range and
 * one value. Returns undefined when the codes fit neither without also
 * declaring a value that was not listed.
 */
function spssMissingDeclaration(
  variable: SurveyVariable,
  values: VariableValue[],
): string | undefined {
  if (values.length <= 3) {
    return formatSpssList(values)
  }

  const discrete = ['binary', 'nominal', 'ordinal', 'count'].includes(
    variable.type,
  )

  if (!discrete || !values.every((value) => Number.isInteger(value))) {
    return undefined
  }

  const sorted = (values as number[]).slice().sort((a, b) => a - b)
  const isRun = (run: number[]) => run[run.length - 1] - run[0] < run.length
  const codes = [...new Set(sorted)]

  if (isRun(codes)) {
    return `${codes[0]} THRU ${codes[codes.length - 1]}`
  }

  // One code apart from the run, at either end.
  for (const [run, single] of [
    [codes.slice(1), codes[0]],
    [codes.slice(0, -1), codes[codes.length - 1]],
  ] as const) {
    if (isRun(run)) {
      return `${run[0]} THRU ${run[run.length - 1]}, ${single}`
    }
  }

  return undefined
}

function renderRangeCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const min = numberOrStringParameter(step, 'min') ?? variable.validRange?.min
    const max = numberOrStringParameter(step, 'max') ?? variable.validRange?.max
    const conditions = [
      min !== undefined
        ? `${variable.name} < ${formatSpssValue(min)}`
        : undefined,
      max !== undefined
        ? `${variable.name} > ${formatSpssValue(max)}`
        : undefined,
    ].filter((condition): condition is string => Boolean(condition))

    if (conditions.length === 0) {
      const message = `Range check "${step.id}" has no min or max for "${variable.name}".`
      context.warnings.push(message)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    const flag = context.names.forVariable('range', step, variable.name)
    lines.push(
      `NUMERIC ${flag} (F1.0).`,
      `COMPUTE ${flag} = 0.`,
      `IF (${spssPresent(variable)} AND (${conditions.join(' OR ')})) ${flag} = 1.`,
      spssFlagLabel(flag, `Flag: ${variable.name} outside expected range`),
      'EXECUTE.',
    )
  })

  return lines.join('\n')
}

function renderDomainCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const allowedValues = allowedDomainValues(step, variable)

    if (allowedValues.length === 0) {
      const message = `Domain check "${step.id}" has no allowed values for "${variable.name}".`
      context.warnings.push(message)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    const flag = context.names.forVariable('domain', step, variable.name)
    lines.push(
      `NUMERIC ${flag} (F1.0).`,
      `COMPUTE ${flag} = 0.`,
      `IF (${spssPresent(variable)} AND NOT ANY(${variable.name}, ${formatSpssList(allowedValues)})) ${flag} = 1.`,
      spssFlagLabel(flag, `Flag: ${variable.name} outside allowed domain`),
      'EXECUTE.',
    )
  })

  return lines.join('\n')
}

function renderOutlierFlag(step: CleaningStep, context: RenderContext): string {
  const method = normalizeMethodName(step.parameters.method) ?? 'tukey'
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    if (!isContinuousOutlierVariable(variable)) {
      const message = `Outlier method "${method}" is only rendered for continuous or count variables; "${variable.name}" is ${variable.type}.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    const message = `SPSS v18 ${method} outlier thresholds are emitted as a review template; verify thresholds before running production syntax.`
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))

    if (method === 'mad' || method === 'mad_robust') {
      lines.push(...renderMadOutlierTemplate(step, variable, context))
      return
    }

    if (method === 'tukey' || method === 'tukey_fences') {
      lines.push(...renderTukeyOutlierTemplate(step, variable, context))
      return
    }

    const unsupportedMessage = `Outlier method "${method}" is not supported by the current SPSS v18 renderer; no deletion, capping, or winsorisation syntax was generated.`
    context.warnings.push(`Step "${step.id}": ${unsupportedMessage}`)
    lines.push(
      spssComment(rendererWarning(context.commentLanguage, unsupportedMessage)),
    )
  })

  return lines.join('\n')
}

function renderStructuralMissingCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const targetVariable = variables[0]
  const lines = [renderSpssStepComment(step, context.commentLanguage)]
  const partialMessage =
    'SPSS structural-missing checks are rendered as review flags only; values are not recoded or imputed.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    spssComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (!targetVariable) {
    const message = `Structural-missing step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    const message = `Structural-missing step "${step.id}" has no condition; review the Cleaning Plan notes manually.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    lines.push(...renderAdaptationNote(context, step.id, resolved, spssComment))
    return lines.join('\n')
  }

  const condition = resolved.text

  const flag = context.names.forVariable(
    'structural_missing',
    step,
    targetVariable.name,
  )
  const translatedCondition = translateCondition(
    resolved.condition,
    'spss18',
    context.variablesByName,
  )

  lines.push(
    spssComment(
      rendererComment(context.commentLanguage, 'comment.structuralCondition', {
        condition,
      }),
    ),
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = 0.`,
    `IF ((${translatedCondition}) AND ${spssPresent(targetVariable)}) ${flag} = 1.`,
    spssFlagLabel(
      flag,
      `Flag: ${targetVariable.name} present when structurally missing`,
    ),
    'EXECUTE.',
  )

  return lines.join('\n')
}

function renderSkipPatternCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const targetVariable = variables[0]
  const lines = [renderSpssStepComment(step, context.commentLanguage)]
  const partialMessage =
    'SPSS skip-pattern checks use simple applicability conditions and only flag possible routing violations.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    spssComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (!targetVariable) {
    const message = `Skip-pattern step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    const message = `Skip-pattern step "${step.id}" has no applicability condition; review the questionnaire routing manually.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    lines.push(...renderAdaptationNote(context, step.id, resolved, spssComment))
    return lines.join('\n')
  }

  const condition = resolved.text

  const flag = context.names.forVariable(
    'skip_pattern',
    step,
    targetVariable.name,
  )
  const translatedCondition = translateCondition(
    resolved.condition,
    'spss18',
    context.variablesByName,
  )

  lines.push(
    spssComment(
      rendererComment(context.commentLanguage, 'comment.applicableWhen', {
        condition,
      }),
    ),
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = 0.`,
    `IF (NOT (${translatedCondition}) AND ${spssPresent(targetVariable)}) ${flag} = 1.`,
    spssFlagLabel(
      flag,
      `Flag: ${targetVariable.name} present outside skip pattern`,
    ),
    'EXECUTE.',
  )

  return lines.join('\n')
}

function renderConsistencyCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]
  const resolved = stepCondition(step, context.variablesByName)
  const partialMessage =
    'SPSS consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    spssComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (resolved.status === 'none') {
    const message = `Consistency check "${step.id}" has no condition; no executable flag was generated.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    lines.push(...renderAdaptationNote(context, step.id, resolved, spssComment))
    return lines.join('\n')
  }

  const condition = resolved.text

  const flag = context.names.forStep('consistency', step)
  const translatedCondition = translateCondition(
    resolved.condition,
    'spss18',
    context.variablesByName,
  )

  lines.push(
    spssComment(
      rendererComment(context.commentLanguage, 'comment.flagCondition', {
        condition,
      }),
    ),
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = 0.`,
    `IF (${translatedCondition}) ${flag} = 1.`,
    spssFlagLabel(flag, `Flag: consistency review for ${step.id}`),
    'EXECUTE.',
  )

  return lines.join('\n')
}

function renderDuplicateIdCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  if (variables.length === 0) {
    const message = `Duplicate ID check "${step.id}" has no identifier variables.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const byVariables = variables.map((variable) => variable.name).join(' ')
  const flag = context.names.forStep('duplicate', step)
  const firstFlag = context.names.forStep('duplicate_first', step)
  const lastFlag = context.names.forStep('duplicate_last', step)

  lines.push(
    spssComment(
      rendererComment(
        context.commentLanguage,
        'comment.duplicateNoDelete.spss',
      ),
    ),
    `SORT CASES BY ${byVariables}.`,
    `MATCH FILES FILE=* /BY ${byVariables} /FIRST=${firstFlag} /LAST=${lastFlag}.`,
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = (${firstFlag} = 0 OR ${lastFlag} = 0).`,
    spssFlagLabel(flag, `Flag: duplicate identifier for ${byVariables}`),
    'EXECUTE.',
  )

  return lines.join('\n')
}

function renderMissingnessDiagnosis(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [
    renderSpssStepComment(step, context.commentLanguage),
    `FREQUENCIES VARIABLES=${variables.map((variable) => variable.name).join(' ')} /FORMAT=NOTABLE /MISSING=INCLUDE.`,
  ]

  variables.forEach((variable) => {
    const flag = context.names.forVariable(
      'missing_indicator',
      step,
      variable.name,
    )
    lines.push(
      `NUMERIC ${flag} (F1.0).`,
      isTextVariable(variable)
        ? `COMPUTE ${flag} = (RTRIM(${variable.name}) = "").`
        : `COMPUTE ${flag} = MISSING(${variable.name}).`,
      spssFlagLabel(flag, `Indicator: ${variable.name} is missing`),
      'EXECUTE.',
    )
  })

  return lines.join('\n')
}

function renderImputation(step: CleaningStep, context: RenderContext): string {
  const lines = [
    renderSpssStepComment(step, context.commentLanguage),
    spssComment(
      rendererWarning(
        context.commentLanguage,
        'SPSS multiple imputation requires the relevant SPSS functionality and analyst review',
      ),
    ),
    spssComment(
      rendererComment(context.commentLanguage, 'comment.spssImputationReview'),
    ),
    spssComment(
      rendererComment(
        context.commentLanguage,
        'comment.spssImputationExclusions',
      ),
    ),
  ]
  context.warnings.push(
    `Step "${step.id}": SPSS v18 multiple imputation syntax requires module availability and analyst review.`,
  )

  if (selectsStructuralMissing(step.parameters)) {
    const message =
      'Structural missing values were requested for imputation and have been blocked.'
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
  }

  const imputedVariables = findStepVariables(
    step,
    context.variablesByName,
  ).filter((variable) => {
    if (isIdentifierVariable(variable)) {
      const message = `Identifier variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return false
    }

    if (isDesignVariable(variable)) {
      const message = `Design variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return false
    }

    return canImputeVariable(variable)
  })

  if (imputedVariables.length === 0) {
    const message = `Imputation step "${step.id}" has no variables suitable for SPSS imputation.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  lines.push(
    `MULTIPLE IMPUTATION ${imputedVariables.map((variable) => variable.name).join(' ')}`,
    '  /IMPUTE METHOD=AUTO NIMPUTATIONS=5 MAXPCTMISSING=NONE',
    `  /MISSINGSUMMARIES VARIABLES=${imputedVariables.map((variable) => variable.name).join(' ')}`,
    '  /IMPUTATIONSUMMARIES MODELS DESCRIPTIVES.',
    spssComment(
      rendererComment(context.commentLanguage, 'comment.spssImputationInspect'),
    ),
  )

  return lines.join('\n')
}

function renderAuditLog(step: CleaningStep, context: RenderContext): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]
  const message =
    'SPSS audit-log support is partial: this section documents review guidance but does not create a separate audit table.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(
    spssComment(rendererWarning(context.commentLanguage, message)),
    spssComment(
      rendererComment(context.commentLanguage, 'comment.reviewGeneratedFlags'),
    ),
  )

  return lines.join('\n')
}

function renderSummaryReport(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderSpssStepComment(step, context.commentLanguage)]
  const message =
    'SPSS summary-report support is partial: basic summaries are emitted for review, not a publication-ready report.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(spssComment(rendererWarning(context.commentLanguage, message)))

  if (variables.length > 0) {
    lines.push(
      `FREQUENCIES VARIABLES=${variables.map((variable) => variable.name).join(' ')} /MISSING=INCLUDE.`,
    )
  } else {
    lines.push(
      spssComment(
        rendererComment(context.commentLanguage, 'comment.noSummaryVariables'),
      ),
    )
  }

  return lines.join('\n')
}

function renderMadOutlierTemplate(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
): string[] {
  const language = context.commentLanguage
  const threshold = numberParameter(step, 'threshold') ?? 3.5
  const flag = context.names.forVariable('mad', step, variable.name)

  return [
    spssComment(
      rendererComment(language, 'comment.spssMadPlaceholder', {
        variable: variable.name,
      }),
    ),
    spssComment(
      rendererComment(language, 'comment.spssMadThreshold', { threshold }),
    ),
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = 0.`,
    spssComment(
      rendererComment(language, 'comment.spssMadIf', {
        variable: variable.name,
        threshold,
        flag,
      }),
    ),
    spssFlagLabel(flag, `Flag: ${variable.name} possible MAD outlier`),
    'EXECUTE.',
  ]
}

function renderTukeyOutlierTemplate(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
): string[] {
  const language = context.commentLanguage
  const multiplier = numberParameter(step, 'multiplier') ?? 1.5
  const flag = context.names.forVariable('tukey', step, variable.name)

  return [
    spssComment(
      rendererComment(language, 'comment.spssTukeyPlaceholder', {
        variable: variable.name,
      }),
    ),
    spssComment(
      rendererComment(language, 'comment.spssTukeyMultiplier', { multiplier }),
    ),
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = 0.`,
    spssComment(
      rendererComment(language, 'comment.spssTukeyIf', {
        variable: variable.name,
        flag,
      }),
    ),
    spssFlagLabel(flag, `Flag: ${variable.name} possible Tukey outlier`),
    'EXECUTE.',
  ]
}
