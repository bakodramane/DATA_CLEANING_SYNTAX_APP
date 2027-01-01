import type {
  CleaningPlan,
  CleaningStep,
  CleaningStepType,
  SurveyVariable,
  VariableValue,
  StepRequiringAdaptation,
} from '../../core'
import { isDesignVariable, stepCondition } from '../../core'
import { renderAdaptationNote, translateCondition } from '../conditions'
import { rendererComment, type LanguageCode } from '../../i18n'
import type {
  RenderedScript,
  RenderOptions,
  UnsupportedRenderedStep,
} from '../types'
import {
  createUnsupportedStep,
  duplicateFlagName,
  selectsStructuralMissing,
  stepFlagName,
} from '../helpers'
import {
  findStepVariables,
  flagName,
  formatGeneratedAt,
  formatRCharacterVector,
  formatRValue,
  formatRVector,
  indexVariables,
  isContinuousOutlierVariable,
  makeFilename,
  methodForMice,
  naLiteralForVariable,
  normalizeMethodName,
  numberOrStringParameter,
  numberParameter,
  quoteRString,
  rVariableReference,
  stringArrayParameter,
  unique,
  variableValueArrayParameter,
} from './helpers'
import {
  renderPackageSection,
  renderStepComment,
  renderTitleBlock,
  renderUnsupportedStepComment,
  renderWarningComment,
} from './templates'

const SUPPORTED_R_STEP_TYPES = new Set<CleaningStepType>([
  'variable_label',
  'value_label',
  'missing_value_declaration',
  'range_check',
  'domain_check',
  'structural_missing_check',
  'skip_pattern_check',
  'consistency_check',
  'duplicate_id_check',
  'outlier_flag',
  'missingness_diagnosis',
  'imputation',
  'audit_log',
  'summary_report',
])

interface RenderContext {
  dataFrameName: string
  variablesByName: Map<string, SurveyVariable>
  warnings: string[]
  unsupportedSteps: UnsupportedRenderedStep[]
  requiresAdaptation: StepRequiringAdaptation[]
  commentLanguage: LanguageCode
}

export function renderRScript(
  cleaningPlan: CleaningPlan,
  options: RenderOptions = {},
): RenderedScript {
  const dataFrameName = options.dataFrameName ?? 'data'
  const context: RenderContext = {
    dataFrameName,
    variablesByName: indexVariables(cleaningPlan.variables),
    warnings: [],
    unsupportedSteps: [],
    requiresAdaptation: [],
    commentLanguage: options.language ?? 'en',
  }

  const sections = [
    renderTitleBlock(
      cleaningPlan,
      formatGeneratedAt(options.generatedAt),
      context.commentLanguage,
    ),
    renderPackageSection(dataFrameName, context.commentLanguage),
    ...cleaningPlan.steps.map((step) => renderStep(step, context)),
  ]

  return {
    language: 'r',
    filename: options.filename ?? makeFilename(cleaningPlan),
    content: `${sections.filter(Boolean).join('\n\n')}\n`,
    warnings: context.warnings,
    unsupportedSteps: context.unsupportedSteps,
    requiresAdaptation: context.requiresAdaptation,
  }
}

function renderStep(step: CleaningStep, context: RenderContext): string {
  if (!SUPPORTED_R_STEP_TYPES.has(step.type)) {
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
  const unsupportedStep = createUnsupportedStep(step, 'R')

  context.unsupportedSteps.push(unsupportedStep)
  context.warnings.push(`Step "${step.id}": ${unsupportedStep.reason}`)

  return renderUnsupportedStepComment(
    step,
    unsupportedStep,
    context.commentLanguage,
  )
}

function renderVariableLabels(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]

  variables.forEach((variable) => {
    lines.push(
      `# ${rendererComment(context.commentLanguage, 'comment.variableLabel', {
        variable: variable.name,
      })}`,
      `var_label(${rVariableReference(context.dataFrameName, variable.name)}) <- ${quoteRString(variable.label)}`,
    )
  })

  return lines.join('\n')
}

function renderValueLabels(step: CleaningStep, context: RenderContext): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]

  variables.forEach((variable) => {
    if (!variable.valueLabels || variable.valueLabels.length === 0) {
      const message = `Variable "${variable.name}" has no value labels to render.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    const labelPairs = variable.valueLabels
      .map(
        (label) =>
          `${quoteRString(label.label)} = ${formatRValue(label.value)}`,
      )
      .join(', ')

    lines.push(
      `# ${rendererComment(context.commentLanguage, 'comment.valueLabels', {
        variable: variable.name,
      })}`,
      `val_labels(${rVariableReference(context.dataFrameName, variable.name)}) <- c(${labelPairs})`,
    )
  })

  return lines.join('\n')
}

function renderMissingValueDeclarations(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]

  variables.forEach((variable) => {
    const missingCodes = variable.declaredMissingCodes ?? []

    if (missingCodes.length === 0) {
      const message = `Variable "${variable.name}" has no declared missing codes to recode.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    const codes = missingCodes.map((missingCode) => missingCode.value)

    lines.push(
      `# ${rendererComment(
        context.commentLanguage,
        'comment.declaredMissingCodes',
        {
          variable: variable.name,
          values: codes.map(formatRValue).join(', '),
        },
      )}`,
      `# ${rendererComment(context.commentLanguage, 'comment.rRecodedMissing')}`,
      `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
      '  mutate(',
      `    ${variable.name} = if_else(${variable.name} %in% ${formatRVector(codes)}, ${naLiteralForVariable(variable)}, ${variable.name})`,
      '  )',
    )
  })

  return lines.join('\n')
}

function renderRangeCheck(step: CleaningStep, context: RenderContext): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]

  variables.forEach((variable) => {
    const min = numberOrStringParameter(step, 'min') ?? variable.validRange?.min
    const max = numberOrStringParameter(step, 'max') ?? variable.validRange?.max
    const conditions = [
      min !== undefined ? `${variable.name} < ${formatRValue(min)}` : undefined,
      max !== undefined ? `${variable.name} > ${formatRValue(max)}` : undefined,
    ].filter((condition): condition is string => Boolean(condition))

    if (conditions.length === 0) {
      const message = `Range check "${step.id}" has no min or max for "${variable.name}".`
      context.warnings.push(message)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    lines.push(
      `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
      '  mutate(',
      `    ${flagName(variable, 'range')} = if_else(!is.na(${variable.name}) & (${conditions.join(' | ')}), 1L, 0L)`,
      '  )',
    )
  })

  return lines.join('\n')
}

function renderDomainCheck(step: CleaningStep, context: RenderContext): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]

  variables.forEach((variable) => {
    const allowedValues = allowedDomainValues(step, variable)

    if (allowedValues.length === 0) {
      const message = `Domain check "${step.id}" has no allowed values for "${variable.name}".`
      context.warnings.push(message)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    lines.push(
      `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
      '  mutate(',
      `    ${flagName(variable, 'domain')} = if_else(!is.na(${variable.name}) & !(${variable.name} %in% ${formatRVector(allowedValues)}), 1L, 0L)`,
      '  )',
    )
  })

  return lines.join('\n')
}

function renderOutlierFlag(step: CleaningStep, context: RenderContext): string {
  const variables = findStepVariables(step, context.variablesByName)
  const method = normalizeMethodName(step.parameters.method) ?? 'tukey'
  const lines = [renderStepComment(step, context.commentLanguage)]

  variables.forEach((variable) => {
    if (!isContinuousOutlierVariable(variable)) {
      const message = `Outlier method "${method}" is only rendered for continuous or count variables; "${variable.name}" is ${variable.type}.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    if (method === 'mad' || method === 'mad_robust') {
      lines.push(...renderMadOutlierCode(step, variable, context.dataFrameName))
      return
    }

    if (method === 'tukey' || method === 'tukey_fences') {
      lines.push(
        ...renderTukeyOutlierCode(step, variable, context.dataFrameName),
      )
      return
    }

    const message = `Outlier method "${method}" is not supported by the current R renderer; no deletion, capping, or winsorisation code was generated.`
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(renderWarningComment(message, context.commentLanguage))
  })

  return lines.join('\n')
}

function renderStructuralMissingCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const targetVariable = variables[0]
  const lines = [renderStepComment(step, context.commentLanguage)]
  const partialMessage =
    'R structural-missing checks are rendered as review flags only; values are not recoded or imputed.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(renderWarningComment(partialMessage, context.commentLanguage))

  if (!targetVariable) {
    const message = `Structural-missing step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    const message = `Structural-missing step "${step.id}" has no condition; review the Cleaning Plan notes manually.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    lines.push(
      ...renderAdaptationNote(
        context,
        step.id,
        resolved,
        (message) => `# ${message}`,
      ),
    )
    return lines.join('\n')
  }

  const condition = resolved.text

  const translatedCondition = translateCondition(
    resolved.condition,
    'r',
    context.variablesByName,
    context.dataFrameName,
  )

  lines.push(
    `# ${rendererComment(
      context.commentLanguage,
      'comment.structuralCondition',
      {
        condition,
      },
    )}`,
    `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
    '  mutate(',
    `    ${flagName(targetVariable, 'structural_missing')} = if_else((${translatedCondition}) & !is.na(${targetVariable.name}), 1L, 0L)`,
    '  )',
  )

  return lines.join('\n')
}

function renderSkipPatternCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const targetVariable = variables[0]
  const lines = [renderStepComment(step, context.commentLanguage)]
  const partialMessage =
    'R skip-pattern checks use simple applicability conditions and only flag possible routing violations.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(renderWarningComment(partialMessage, context.commentLanguage))

  if (!targetVariable) {
    const message = `Skip-pattern step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    const message = `Skip-pattern step "${step.id}" has no applicability condition; review the questionnaire routing manually.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    lines.push(
      ...renderAdaptationNote(
        context,
        step.id,
        resolved,
        (message) => `# ${message}`,
      ),
    )
    return lines.join('\n')
  }

  const condition = resolved.text

  const translatedCondition = translateCondition(
    resolved.condition,
    'r',
    context.variablesByName,
    context.dataFrameName,
  )

  lines.push(
    `# ${rendererComment(context.commentLanguage, 'comment.applicableWhen', {
      condition,
    })}`,
    `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
    '  mutate(',
    `    ${flagName(targetVariable, 'skip_pattern')} = if_else(!(${translatedCondition}) & !is.na(${targetVariable.name}), 1L, 0L)`,
    '  )',
  )

  return lines.join('\n')
}

function renderConsistencyCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const lines = [renderStepComment(step, context.commentLanguage)]
  const resolved = stepCondition(step, context.variablesByName)
  const partialMessage =
    'R consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(renderWarningComment(partialMessage, context.commentLanguage))

  if (resolved.status === 'none') {
    const message = `Consistency check "${step.id}" has no condition; no executable flag was generated.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    lines.push(
      ...renderAdaptationNote(
        context,
        step.id,
        resolved,
        (message) => `# ${message}`,
      ),
    )
    return lines.join('\n')
  }

  const condition = resolved.text

  const translatedCondition = translateCondition(
    resolved.condition,
    'r',
    context.variablesByName,
    context.dataFrameName,
  )

  lines.push(
    `# ${rendererComment(context.commentLanguage, 'comment.flagCondition', {
      condition,
    })}`,
    `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
    '  mutate(',
    `    ${stepFlagName(step, 'consistency')} = if_else(${translatedCondition}, 1L, 0L)`,
    '  )',
  )

  return lines.join('\n')
}

function renderDuplicateIdCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]

  if (variables.length === 0) {
    const message = `Duplicate ID check "${step.id}" has no identifier variables.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  const variableNames = variables.map((variable) => variable.name)
  const keyName = `${duplicateFlagName(step)}_key`
  const flag = duplicateFlagName(step)

  lines.push(
    `# ${rendererComment(context.commentLanguage, 'comment.duplicateNoDelete')}`,
    `${keyName} <- ${context.dataFrameName} %>% select(all_of(${formatRCharacterVector(variableNames)}))`,
    `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
    '  mutate(',
    `    ${flag} = if_else(if_all(all_of(${formatRCharacterVector(variableNames)}), ~ !is.na(.x)) & (duplicated(${keyName}) | duplicated(${keyName}, fromLast = TRUE)), 1L, 0L)`,
    '  )',
  )

  return lines.join('\n')
}

function renderMissingnessDiagnosis(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const createIndicators =
    step.parameters.createIndicators === true ||
    step.parameters.createIndicatorVariables === true
  const lines = [renderStepComment(step, context.commentLanguage)]

  const summaries = variables.map((variable) =>
    [
      '  data.frame(',
      `    variable = ${quoteRString(variable.name)},`,
      `    n_missing = sum(is.na(${rVariableReference(context.dataFrameName, variable.name)})),`,
      `    pct_missing = mean(is.na(${rVariableReference(context.dataFrameName, variable.name)})) * 100`,
      '  )',
    ].join('\n'),
  )

  lines.push(
    'missingness_summary <- bind_rows(',
    summaries.join(',\n'),
    ')',
    'print(missingness_summary)',
  )

  if (createIndicators) {
    lines.push(
      `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
      '  mutate(',
      variables
        .map(
          (variable) =>
            `    missing_${variable.name} = if_else(is.na(${variable.name}), 1L, 0L)`,
        )
        .join(',\n'),
      '  )',
    )
  }

  return lines.join('\n')
}

function renderImputation(step: CleaningStep, context: RenderContext): string {
  const requestedVariables = findStepVariables(step, context.variablesByName)
  const lines = [
    renderStepComment(step, context.commentLanguage),
    `# ${rendererComment(context.commentLanguage, 'comment.rImputationReview')}`,
    `# ${rendererComment(context.commentLanguage, 'comment.rMiceDefaults')}`,
    `# ${rendererComment(context.commentLanguage, 'comment.rStructuralExclusion')}`,
    `# ${rendererComment(context.commentLanguage, 'comment.rIdentifierExclusion')}`,
  ]

  if (selectsStructuralMissing(step.parameters)) {
    const message =
      'Structural missing values were requested for imputation and have been blocked.'
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(renderWarningComment(message, context.commentLanguage))
  }

  const imputedVariables = requestedVariables.filter((variable) => {
    const isIdentifier =
      variable.type === 'identifier' || variable.role === 'identifier'

    const isDesign = !isIdentifier && isDesignVariable(variable)

    if (isIdentifier) {
      const message = `Identifier variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
    }

    if (isDesign) {
      const message = `Design variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return false
    }

    if (['binary', 'nominal', 'ordinal'].includes(variable.type)) {
      const message = `Categorical variable "${variable.name}" uses a mice categorical method; review category prevalence and model fit before production use.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
    }

    return !isIdentifier && methodForMice(variable) !== ''
  })

  if (imputedVariables.length === 0) {
    const message = `Imputation step "${step.id}" has no variables that can be rendered for mice().`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  const predictorVariables = defaultMicePredictors(
    context.variablesByName,
    step,
  )
  const imputationVariables = unique([
    ...imputedVariables.map((variable) => variable.name),
    ...predictorVariables,
  ])

  // mice needs factors for categorical variables and plain vectors for the
  // others; labelled columns are converted in the copy only.
  const typeConversions = imputationVariables.flatMap((name) => {
    const variable = context.variablesByName.get(name)

    if (!variable) {
      return []
    }

    const plain = `haven::zap_labels(${variable.name})`
    const converted =
      variable.type === 'ordinal'
        ? `ordered(${plain})`
        : ['binary', 'nominal'].includes(variable.type)
          ? `factor(${plain})`
          : plain

    return [`    ${variable.name} = ${converted}`]
  })

  lines.push(
    `imputation_variables <- ${formatRCharacterVector(imputationVariables)}`,
    `imputation_data <- ${context.dataFrameName} %>% select(all_of(imputation_variables))`,
    `# ${rendererComment(context.commentLanguage, 'comment.rImputationTypes', { dataFrameName: context.dataFrameName })}`,
    'imputation_data <- imputation_data %>%',
    '  mutate(',
    typeConversions.join(',\n'),
    '  )',
    '',
    'mice_methods <- mice::make.method(imputation_data)',
    'mice_methods[] <- ""',
    ...imputedVariables.map(
      (variable) =>
        `mice_methods[${quoteRString(variable.name)}] <- ${quoteRString(methodForMice(variable))}`,
    ),
    '',
    'set.seed(12345)',
    'mice_fit <- mice(imputation_data, m = 5, method = mice_methods, maxit = 10, seed = 12345)',
    'completed_data_example <- complete(mice_fit, action = 1)',
    '',
    `# ${rendererComment(context.commentLanguage, 'comment.rAnalysisGuidance')}`,
    '# fit <- with(mice_fit, lm(outcome ~ income + age + sex))',
    '# pooled <- pool(fit)',
    '# summary(pooled)',
  )

  return lines.join('\n')
}

function renderAuditLog(step: CleaningStep, context: RenderContext): string {
  const lines = [renderStepComment(step, context.commentLanguage)]
  const message =
    'R audit-log support is partial: this section documents review guidance but does not create a separate audit table.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(
    renderWarningComment(message, context.commentLanguage),
    `# ${rendererComment(context.commentLanguage, 'comment.reviewGeneratedFlags')}`,
  )

  return lines.join('\n')
}

function renderSummaryReport(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]
  const message =
    'R summary-report support is partial: basic summaries are emitted for review, not a publication-ready report.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(renderWarningComment(message, context.commentLanguage))

  if (variables.length > 0) {
    const variableNames = variables.map((variable) => variable.name)
    lines.push(
      `summary_report_variables <- ${formatRCharacterVector(variableNames)}`,
      `print(summary(${context.dataFrameName}[summary_report_variables]))`,
    )
  } else {
    lines.push(
      `# ${rendererComment(context.commentLanguage, 'comment.noSummaryVariables')}`,
    )
  }

  return lines.join('\n')
}

function allowedDomainValues(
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

function renderTukeyOutlierCode(
  step: CleaningStep,
  variable: SurveyVariable,
  dataFrameName: string,
): string[] {
  const multiplier = numberParameter(step, 'multiplier') ?? 1.5
  const reference = rVariableReference(dataFrameName, variable.name)

  return [
    `${variable.name}_q1 <- quantile(${reference}, 0.25, na.rm = TRUE)`,
    `${variable.name}_q3 <- quantile(${reference}, 0.75, na.rm = TRUE)`,
    `${variable.name}_iqr <- ${variable.name}_q3 - ${variable.name}_q1`,
    `${variable.name}_lower_tukey <- ${variable.name}_q1 - ${multiplier} * ${variable.name}_iqr`,
    `${variable.name}_upper_tukey <- ${variable.name}_q3 + ${multiplier} * ${variable.name}_iqr`,
    `${dataFrameName} <- ${dataFrameName} %>%`,
    '  mutate(',
    `    ${flagName(variable, 'outlier', 'tukey')} = if_else(!is.na(${variable.name}) & (${variable.name} < ${variable.name}_lower_tukey | ${variable.name} > ${variable.name}_upper_tukey), 1L, 0L)`,
    '  )',
  ]
}

function renderMadOutlierCode(
  step: CleaningStep,
  variable: SurveyVariable,
  dataFrameName: string,
): string[] {
  const threshold = numberParameter(step, 'threshold') ?? 3.5
  const reference = rVariableReference(dataFrameName, variable.name)

  return [
    `${variable.name}_median <- median(${reference}, na.rm = TRUE)`,
    `${variable.name}_mad <- mad(${reference}, constant = 1.4826, na.rm = TRUE)`,
    `${dataFrameName} <- ${dataFrameName} %>%`,
    '  mutate(',
    `    ${flagName(variable, 'outlier', 'mad')} = if_else(!is.na(${variable.name}) & ${variable.name}_mad > 0 & abs(${variable.name} - ${variable.name}_median) / ${variable.name}_mad > ${threshold}, 1L, 0L)`,
    '  )',
  ]
}

function defaultMicePredictors(
  variablesByName: Map<string, SurveyVariable>,
  step: CleaningStep,
): string[] {
  const explicitPredictors = stringArrayParameter(step, 'predictorVariables')

  if (explicitPredictors.length > 0) {
    return explicitPredictors.filter((name) => variablesByName.has(name))
  }

  return [...variablesByName.values()]
    .filter(
      (variable) =>
        !['identifier', 'psu', 'stratum', 'metadata'].includes(variable.role) &&
        methodForMice(variable) !== '',
    )
    .map((variable) => variable.name)
}
