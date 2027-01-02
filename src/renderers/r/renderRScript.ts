import type {
  CleaningPlan,
  CleaningStep,
  CleaningStepType,
  SurveyVariable,
  VariableValue,
  StepRequiringAdaptation,
} from '../../core'
import { isDesignVariable, stepCondition, untestedChecks } from '../../core'
import { renderAdaptationNote, translateCondition } from '../conditions'
import {
  createMissingTests,
  joinTests,
  type MissingTests,
} from '../missingness'
import { createCoverage, type CoverageRecorder } from '../coverage'
import {
  createOutputNames,
  renderOutputNames,
  type OutputNames,
  type VariableNameKind,
} from '../outputNames'
import {
  rendererComment,
  type LanguageCode,
  sanitizeCommentText,
} from '../../i18n'
import type {
  RenderedScript,
  RenderOptions,
  UnsupportedRenderedStep,
} from '../types'
import {
  createUnsupportedStep,
  selectsStructuralMissing,
  createsIndicators,
  renderFlagGuide,
  renderScriptStatus,
  unassessed,
  substitutedImputation,
} from '../helpers'
import {
  findStepVariables,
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
  rName,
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
  /** Variables of the record key, which are never imputed. */
  recordKey: Set<string>
  warnings: string[]
  unsupportedSteps: UnsupportedRenderedStep[]
  requiresAdaptation: StepRequiringAdaptation[]
  commentLanguage: LanguageCode
  names: OutputNames
  tests: MissingTests
  coverage: CoverageRecorder
  parts: RScriptParts
}

/** The lines of one check, which the results script runs on their own. */
export interface CheckCode {
  lines: string[]
  /** Objects that say whether an outlier check could be calculated. */
  outlier?: { count: string; ok: string }
}

export interface RScriptParts {
  /** The lines that declare each variable's missing codes, in plan order. */
  declarations: Array<{ variable: string; lines: string[] }>
  /** By step, then by variable; '' for a check of the whole step. */
  checks: Map<CleaningStep, Map<string, CheckCode>>
  indicators: string[]
}

/** Keeps the code of a check as the script writes it. */
function check(
  context: RenderContext,
  step: CleaningStep,
  variable: string | undefined,
  lines: string[],
  outlier?: CheckCode['outlier'],
): string[] {
  const own = context.parts.checks.get(step) ?? new Map<string, CheckCode>()
  own.set(variable ?? '', { lines, outlier })
  context.parts.checks.set(step, own)
  return lines
}

export function renderRScript(
  cleaningPlan: CleaningPlan,
  options: RenderOptions = {},
): RenderedScript {
  const dataFrameName = options.dataFrameName ?? 'data'
  const { context, body, coverage } = buildRScript(cleaningPlan, options)

  const sections = [
    renderTitleBlock(
      cleaningPlan,
      formatGeneratedAt(options.generatedAt),
      context.commentLanguage,
    ),
    renderScriptStatus(
      coverage,
      'r',
      context.commentLanguage,
      (message) => `# ${message}`,
      options.build,
    ),
    renderPackageSection(dataFrameName, context.commentLanguage),
    renderFlagGuide(
      context.commentLanguage,
      '== 1',
      (message) => `# ${message}`,
    ),
    renderOutputNames(
      context.names,
      context.commentLanguage,
      (message) => `# ${message}`,
    ),
    context.tests.preamble().join('\n'),
    ...body,
  ]

  return {
    language: 'r',
    filename: options.filename ?? makeFilename(cleaningPlan),
    content: `${sections.filter(Boolean).join('\n\n')}\n`,
    warnings: context.warnings,
    unsupportedSteps: context.unsupportedSteps,
    requiresAdaptation: context.requiresAdaptation,
    coverage,
  }
}

/** Every step rendered, with what the renderer learnt on the way. */
export function buildRScript(
  cleaningPlan: CleaningPlan,
  options: RenderOptions = {},
) {
  const dataFrameName = options.dataFrameName ?? 'data'
  const context: RenderContext = {
    dataFrameName,
    variablesByName: indexVariables(cleaningPlan.variables),
    recordKey: new Set(cleaningPlan.record?.key),
    warnings: [],
    unsupportedSteps: [],
    requiresAdaptation: [],
    commentLanguage: options.language ?? 'en',
    names: createOutputNames(cleaningPlan, options.dataFrameName),
    tests: undefined as unknown as MissingTests,
    coverage: createCoverage(cleaningPlan, 'r'),
    parts: { declarations: [], checks: new Map(), indicators: [] },
  }

  context.tests = createMissingTests('r', {
    variables: context.variablesByName,
    names: context.names,
    language: context.commentLanguage,
    dataFrameName: context.dataFrameName,
    warnings: context.warnings,
  })
  const body = cleaningPlan.steps.map((step) => renderStep(step, context))
  const coverage = context.coverage.result(body)

  return { context, body, coverage }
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
    )
    const declaration = [
      `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
      '  mutate(',
      `    ${rName(variable.name)} = if_else(${rName(variable.name)} %in% ${formatRVector(codes)}, ${naLiteralForVariable(variable)}, ${rName(variable.name)})`,
      '  )',
    ]
    context.parts.declarations.push({
      variable: variable.name,
      lines: declaration,
    })
    lines.push(...declaration)
  })

  return lines.join('\n')
}

/** The flag rule: a certain breach is 1, else missing if unassessable. */
function flagLines(
  context: RenderContext,
  flag: string,
  breach: string,
  unassessed?: string,
): string[] {
  const otherwise = unassessed
    ? `if_else(${unassessed}, NA_integer_, 0L)`
    : '0L'

  return [
    `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
    '  mutate(',
    `    ${flag} = if_else(${breach}, 1L, ${otherwise})`,
    '  )',
  ]
}

function renderRangeCheck(step: CleaningStep, context: RenderContext): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]
  const untested = untestedChecks(step, context.variablesByName)

  variables.forEach((variable) => {
    const problem = untested.find((entry) => entry.variable === variable.name)

    if (problem) {
      context.coverage.adaptation(step, variable.name, {
        code: problem.code,
      })
      lines.push(
        ...renderAdaptationNote(
          context,
          step.id,
          { status: 'requires_adaptation', text: '', problem },
          (message) => `# ${message}`,
        ),
      )
      return
    }

    const min = numberOrStringParameter(step, 'min') ?? variable.validRange?.min
    const max = numberOrStringParameter(step, 'max') ?? variable.validRange?.max
    const reference = rVariableReference(context.dataFrameName, variable.name)
    const conditions = [
      min !== undefined ? `${reference} < ${formatRValue(min)}` : undefined,
      max !== undefined ? `${reference} > ${formatRValue(max)}` : undefined,
    ].filter((condition): condition is string => Boolean(condition))

    if (conditions.length === 0) {
      context.coverage.adaptation(step, variable.name, { code: 'no_limits' })
      const message = `Range check "${step.id}" has no min or max for "${variable.name}".`
      context.warnings.push(message)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    const flag = context.names.forVariable('range', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...check(
        context,
        step,
        variable.name,
        flagLines(
          context,
          flag,
          joinTests('r', 'and', [
            context.tests.present(variable.name),
            joinTests('r', 'or', conditions),
          ]),
          context.tests.missing(variable.name),
        ),
      ),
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
      context.coverage.adaptation(step, variable.name, {
        code: 'no_allowed_values',
      })
      const message = `Domain check "${step.id}" has no allowed values for "${variable.name}".`
      context.warnings.push(message)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    const flag = context.names.forVariable('domain', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...check(
        context,
        step,
        variable.name,
        flagLines(
          context,
          flag,
          joinTests('r', 'and', [
            context.tests.present(variable.name),
            `!(${rVariableReference(context.dataFrameName, variable.name)} %in% ${formatRVector(allowedValues)})`,
          ]),
          context.tests.missing(variable.name),
        ),
      ),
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
      context.coverage.unavailable(step, variable.name, {
        code: 'outlier_type',
      })
      const message = `Outlier method "${method}" is only rendered for continuous or count variables; "${variable.name}" is ${variable.type}.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return
    }

    if (method === 'mad' || method === 'mad_robust') {
      context.coverage.executable(
        step,
        variable.name,
        context.names.forVariable('mad', step, variable.name),
      )
      lines.push(
        ...check(
          context,
          step,
          variable.name,
          renderMadOutlierCode(step, variable, context),
          outlierObjects(context, step, variable.name, 'mad_ok'),
        ),
      )
      return
    }

    if (method === 'tukey' || method === 'tukey_fences') {
      context.coverage.executable(
        step,
        variable.name,
        context.names.forVariable('tukey', step, variable.name),
      )
      lines.push(
        ...check(
          context,
          step,
          variable.name,
          renderTukeyOutlierCode(step, variable, context),
          outlierObjects(context, step, variable.name, 'tukey_ok'),
        ),
      )
      return
    }

    context.coverage.adaptation(step, variable.name, {
      code: 'unsupported_method',
    })
    lines.push(
      ...untestedChecks(step, context.variablesByName)
        .filter((problem) => problem.variable === variable.name)
        .flatMap((problem) =>
          renderAdaptationNote(
            context,
            step.id,
            { status: 'requires_adaptation', text: '', problem },
            (note) => `# ${note}`,
          ),
        ),
    )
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
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Structural-missing step "${step.id}" has no condition; review the Cleaning Plan notes manually.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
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
  const flag = context.names.forVariable(
    'structural_missing',
    step,
    targetVariable.name,
  )
  context.coverage.executable(step, targetVariable.name, flag)

  lines.push(
    `# ${rendererComment(
      context.commentLanguage,
      'comment.structuralCondition',
      {
        condition,
      },
    )}`,
    ...check(
      context,
      step,
      targetVariable.name,
      flagLines(
        context,
        flag,
        joinTests('r', 'and', [
          context.tests.present(targetVariable.name),
          translateCondition(
            resolved.condition,
            true,
            'r',
            context.tests,
            context.dataFrameName,
          ),
        ]),
        unassessed(context, 'r', resolved.condition),
      ),
    ),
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
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Skip-pattern step "${step.id}" has no applicability condition; review the questionnaire routing manually.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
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
  const flag = context.names.forVariable(
    'skip_pattern',
    step,
    targetVariable.name,
  )
  context.coverage.executable(step, targetVariable.name, flag)

  lines.push(
    `# ${rendererComment(context.commentLanguage, 'comment.applicableWhen', {
      condition,
    })}`,
    ...check(
      context,
      step,
      targetVariable.name,
      flagLines(
        context,
        flag,
        joinTests('r', 'and', [
          context.tests.present(targetVariable.name),
          translateCondition(
            resolved.condition,
            false,
            'r',
            context.tests,
            context.dataFrameName,
          ),
        ]),
        unassessed(context, 'r', resolved.condition),
      ),
    ),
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

  if (typeof step.parameters.ruleName === 'string') {
    lines.push(
      `# ${rendererComment(context.commentLanguage, 'comment.ruleName', {
        name: sanitizeCommentText(step.parameters.ruleName),
      })}`,
    )
  }

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(renderWarningComment(partialMessage, context.commentLanguage))

  if (resolved.status === 'none') {
    context.coverage.adaptation(step, undefined, { code: 'no_condition' })
    const message = `Consistency check "${step.id}" has no condition; no executable flag was generated.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, undefined, resolved.problem)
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
  const flag = context.names.forStep('consistency', step)
  context.coverage.executable(step, undefined, flag)

  lines.push(
    `# ${rendererComment(context.commentLanguage, 'comment.flagCondition', {
      condition,
    })}`,
    ...check(
      context,
      step,
      undefined,
      flagLines(
        context,
        flag,
        translateCondition(
          resolved.condition,
          true,
          'r',
          context.tests,
          context.dataFrameName,
        ),
        unassessed(context, 'r', resolved.condition),
      ),
    ),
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
    context.coverage.adaptation(step, undefined, { code: 'no_identifier' })
    const message = `Duplicate ID check "${step.id}" has no identifier variables.`
    context.warnings.push(message)
    lines.push(renderWarningComment(message, context.commentLanguage))
    return lines.join('\n')
  }

  const variableNames = variables.map((variable) => variable.name)

  if (step.parameters.checkDuplicates === false) {
    const missing = context.names.forStep('missing_id', step)
    context.coverage.executable(step, undefined, missing)
    lines.push(
      `# ${rendererComment(context.commentLanguage, 'comment.identifierOnly')}`,
      ...check(
        context,
        step,
        undefined,
        flagLines(
          context,
          missing,
          joinTests('r', 'or', variableNames.map(context.tests.missing)),
        ),
      ),
    )
    return lines.join('\n')
  }

  const keyName = context.names.forStep('duplicate_r_key', step)
  const flag = context.names.forStep('duplicate', step)
  const missingId = context.names.forStep('missing_id', step)
  const anyBlank = joinTests(
    'r',
    'or',
    variableNames.map(context.tests.missing),
  )

  context.coverage.executable(step, undefined, missingId, flag)
  lines.push(
    `# ${rendererComment(context.commentLanguage, 'comment.duplicateNoDelete')}`,
    ...check(context, step, undefined, [
      `${keyName} <- ${context.dataFrameName} %>% select(all_of(${formatRCharacterVector(variableNames)}))`,
      `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
      '  mutate(',
      `    ${missingId} = if_else(${anyBlank}, 1L, 0L),`,
      `    ${flag} = if_else(${missingId} == 1L, NA_integer_, if_else(duplicated(${keyName}) | duplicated(${keyName}, fromLast = TRUE), 1L, 0L))`,
      '  )',
    ]),
  )

  return lines.join('\n')
}

function renderMissingnessDiagnosis(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStepComment(step, context.commentLanguage)]

  const summaries = variables.map((variable) =>
    [
      '  data.frame(',
      `    variable = ${quoteRString(variable.name)},`,
      `    n_missing = sum(${context.tests.missing(variable.name)}),`,
      `    pct_missing = mean(${context.tests.missing(variable.name)}) * 100`,
      '  )',
    ].join('\n'),
  )

  const summary = context.names.scratch('missingness_summary')

  lines.push(
    `${summary} <- bind_rows(`,
    summaries.join(',\n'),
    ')',
    `print(${summary})`,
  )

  if (createsIndicators(step)) {
    lines.push(
      `${context.dataFrameName} <- ${context.dataFrameName} %>%`,
      '  mutate(',
      variables
        .map((variable) => {
          const indicator = context.names.forVariable(
            'missing_indicator',
            step,
            variable.name,
          )
          context.parts.indicators.push(indicator)
          return `    ${indicator} = if_else(${context.tests.missing(variable.name)}, 1L, 0L)`
        })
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

  const substituted = substitutedImputation(
    step,
    'multiple imputation with mice, by variable type,',
  )

  if (substituted) {
    context.warnings.push(`Step "${step.id}": ${substituted}`)
    lines.push(renderWarningComment(substituted, context.commentLanguage))
  }

  if (selectsStructuralMissing(step.parameters)) {
    const message =
      'Structural missing values were requested for imputation and have been blocked.'
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(renderWarningComment(message, context.commentLanguage))
  }

  const imputedVariables = requestedVariables.filter((variable) => {
    const isIdentifier =
      variable.type === 'identifier' || variable.role === 'identifier'

    const isKey = !isIdentifier && context.recordKey.has(variable.name)
    const isDesign = !isIdentifier && isDesignVariable(variable)

    if (isKey) {
      const message = `Record key variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(renderWarningComment(message, context.commentLanguage))
      return false
    }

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

  context.coverage.example(step)

  const predictorVariables = defaultMicePredictors(
    context.variablesByName,
    step,
  )
  const imputationVariables = unique([
    ...imputedVariables.map((variable) => variable.name),
    ...predictorVariables,
  ])

  // mice builds formulas from column names and fails on names that need
  // backticks, so the copy gets plain ones.
  const needsPlainNames = imputationVariables.some(
    (name) => rName(name) !== name,
  )
  const copyName = (name: string): string => {
    if (rName(name) === name) {
      return name
    }

    let plain = `v_${name.replace(/^_+/, '')}`

    while (context.variablesByName.has(plain)) {
      plain = `${plain}_`
    }

    return plain
  }

  // mice needs factors for categorical variables and plain vectors for the
  // others; labelled columns are converted in the copy only.
  const typeConversions = imputationVariables.flatMap((name) => {
    const variable = context.variablesByName.get(name)

    if (!variable) {
      return []
    }

    const plain = `haven::zap_labels(${copyName(variable.name)})`
    const converted =
      variable.type === 'ordinal'
        ? `ordered(${plain})`
        : ['binary', 'nominal'].includes(variable.type)
          ? `factor(${plain})`
          : plain

    return [`    ${copyName(variable.name)} = ${converted}`]
  })

  const names = context.names
  const list = names.scratch('imputation_variables')
  const copy = names.scratch('imputation_data')
  const methods = names.scratch('mice_methods')
  const fit = names.forStep('mice_fit', step)
  const completed = names.forStep('completed_data', step)

  lines.push(
    `${list} <- ${formatRCharacterVector(imputationVariables)}`,
    `${copy} <- ${context.dataFrameName} %>% select(all_of(${list}))`,
    ...(needsPlainNames
      ? [
          `# ${rendererComment(context.commentLanguage, 'comment.rPlainNames')}`,
          `names(${copy}) <- ${formatRCharacterVector(imputationVariables.map(copyName))}`,
        ]
      : []),
    `# ${rendererComment(context.commentLanguage, 'comment.rImputationTypes', { dataFrameName: context.dataFrameName })}`,
    `${copy} <- ${copy} %>%`,
    '  mutate(',
    typeConversions.join(',\n'),
    '  )',
    '',
    `${methods} <- mice::make.method(${copy})`,
    `${methods}[] <- ""`,
    ...imputedVariables.map(
      (variable) =>
        `${methods}[${quoteRString(copyName(variable.name))}] <- ${quoteRString(methodForMice(variable))}`,
    ),
    '',
    'set.seed(12345)',
    `${fit} <- mice(${copy}, m = 5, method = ${methods}, maxit = 10, seed = 12345)`,
    `${completed} <- complete(${fit}, action = 1)`,
    ...(needsPlainNames ? [`names(${completed}) <- ${list}`] : []),
    '',
    `# ${rendererComment(context.commentLanguage, 'comment.rAnalysisGuidance')}`,
    `# fit <- with(${fit}, lm(outcome ~ income + age + sex))`,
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
    const list = context.names.scratch('summary_report_variables')
    lines.push(
      `${list} <- ${formatRCharacterVector(variableNames)}`,
      `print(summary(${context.dataFrameName}[${list}]))`,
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

function outlierObjects(
  context: RenderContext,
  step: CleaningStep,
  variable: string,
  ok: 'tukey_ok' | 'mad_ok',
) {
  return {
    count: rName(context.names.forVariable('n_valid', step, variable)),
    ok: rName(context.names.forVariable(ok, step, variable)),
  }
}

// The computed values are read through .env, so that a data column with the
// same name cannot take their place inside mutate().
function outlierValues(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
) {
  const name = (kind: VariableNameKind) =>
    rName(context.names.forVariable(kind, step, variable.name))
  const values = name('values')
  const count = name('n_valid')
  const reference = rVariableReference(context.dataFrameName, variable.name)

  return {
    name,
    values,
    count,
    lines: [
      `${values} <- as.numeric(replace(${reference}, ${context.tests.missing(variable.name)}, NA))`,
      `${count} <- sum(!is.na(${values}))`,
    ],
  }
}

function outlierFlagLines(
  context: RenderContext,
  variable: SurveyVariable,
  flag: string,
  values: string,
  ok: string,
  outside: string,
): string[] {
  const note = rendererComment(context.commentLanguage, 'outlier.notAssessed', {
    variable: variable.name,
  })

  return [
    `if (!${ok}) message(${quoteRString(note)})`,
    ...flagLines(
      context,
      flag,
      `.env$${ok} & !is.na(.env$${values}) & (${outside})`,
      `!.env$${ok} | is.na(.env$${values})`,
    ),
  ]
}

function renderTukeyOutlierCode(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
): string[] {
  const multiplier = numberParameter(step, 'multiplier') ?? 1.5
  const { name, values, count, lines } = outlierValues(step, variable, context)
  const [q1, q3, iqr, lower, upper, ok] = (
    ['q1', 'q3', 'iqr', 'lower', 'upper', 'tukey_ok'] as const
  ).map(name)

  return [
    `# ${rendererComment(context.commentLanguage, 'outlier.rule', { variable: variable.name })}`,
    ...lines,
    `${q1} <- quantile(${values}, 0.25, na.rm = TRUE, names = FALSE)`,
    `${q3} <- quantile(${values}, 0.75, na.rm = TRUE, names = FALSE)`,
    `${iqr} <- ${q3} - ${q1}`,
    `${lower} <- ${q1} - ${multiplier} * ${iqr}`,
    `${upper} <- ${q3} + ${multiplier} * ${iqr}`,
    `${ok} <- ${count} >= 20 && isTRUE(${iqr} > 0)`,
    ...outlierFlagLines(
      context,
      variable,
      context.names.forVariable('tukey', step, variable.name),
      values,
      ok,
      `.env$${values} < .env$${lower} | .env$${values} > .env$${upper}`,
    ),
  ]
}

function renderMadOutlierCode(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
): string[] {
  const threshold = numberParameter(step, 'threshold') ?? 3.5
  const { name, values, count, lines } = outlierValues(step, variable, context)
  const [median, mad, ok] = (['median', 'mad_value', 'mad_ok'] as const).map(
    name,
  )

  return [
    `# ${rendererComment(context.commentLanguage, 'outlier.rule', { variable: variable.name })}`,
    ...lines,
    `${median} <- median(${values}, na.rm = TRUE)`,
    `${mad} <- mad(${values}, constant = 1.4826, na.rm = TRUE)`,
    `${ok} <- ${count} >= 20 && isTRUE(${mad} > 0)`,
    ...outlierFlagLines(
      context,
      variable,
      context.names.forVariable('mad', step, variable.name),
      values,
      ok,
      `abs(.env$${values} - .env$${median}) / .env$${mad} > ${threshold}`,
    ),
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
