import type {
  CleaningPlan,
  CleaningStep,
  SurveyVariable,
  VariableValue,
  StepRequiringAdaptation,
} from '../../core'
import {
  isDesignVariable,
  stepCondition,
  untestedChecks,
  valueKind,
} from '../../core'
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
import { wrapSpssSyntax } from './wrapLines'
import {
  rendererComment,
  rendererWarning,
  type LanguageCode,
  sanitizeCommentText,
} from '../../i18n'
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
  createsIndicators,
  renderFlagGuide,
  renderScriptStatus,
  unassessed,
  substitutedImputation,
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
  /** Variables of the record key, which are never imputed. */
  recordKey: Set<string>
  warnings: string[]
  unsupportedSteps: UnsupportedRenderedStep[]
  requiresAdaptation: StepRequiringAdaptation[]
  commentLanguage: LanguageCode
  names: OutputNames
  tests: MissingTests
  coverage: CoverageRecorder
}

export function renderSpssScript(
  cleaningPlan: CleaningPlan,
  options: RenderOptions = {},
): RenderedScript {
  const context: RenderContext = {
    variablesByName: indexVariables(cleaningPlan.variables),
    recordKey: new Set(cleaningPlan.record?.key),
    warnings: [],
    unsupportedSteps: [],
    requiresAdaptation: [],
    commentLanguage: options.language ?? 'en',
    names: createOutputNames(cleaningPlan),
    tests: undefined as unknown as MissingTests,
    coverage: createCoverage(cleaningPlan, 'spss18'),
  }

  context.tests = createMissingTests('spss18', {
    variables: context.variablesByName,
    names: context.names,
    language: context.commentLanguage,
    warnings: context.warnings,
  })
  const body = cleaningPlan.steps.map((step) => renderStep(step, context))
  const coverage = context.coverage.result(body)
  const sections = [
    renderSpssTitleBlock(
      cleaningPlan,
      options.generatedAt,
      context.commentLanguage,
    ),
    renderScriptStatus(
      coverage,
      'spss18',
      context.commentLanguage,
      spssComment,
      options.build,
    ),
    renderUnusableNames(cleaningPlan, context, 'SPSS', spssComment),
    renderFlagGuide(context.commentLanguage, '= 1', spssComment),
    renderOutputNames(context.names, context.commentLanguage, spssComment),
    context.tests.preamble().join('\n'),
    ...body,
  ]

  return {
    language: 'spss18',
    filename: options.filename ?? makeSpssFilename(cleaningPlan),
    content: wrapSpssSyntax(`${sections.filter(Boolean).join('\n\n')}\n`),
    warnings: context.warnings,
    unsupportedSteps: context.unsupportedSteps,
    requiresAdaptation: context.requiresAdaptation,
    coverage,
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

/**
 * The contents of MISSING VALUES, which takes three values, or one range and
 * one value. Returns undefined when the codes fit neither without also
 * declaring a value that was not listed.
 */
function isTextVariable(variable: SurveyVariable): boolean {
  return valueKind(variable) === 'text'
}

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

/** The flag rule: a certain breach is 1, else missing if unassessable. */
function flagLines(
  flag: string,
  label: string,
  breach: string,
  unassessed?: string,
): string[] {
  return [
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = 0.`,
    ...(unassessed ? [`IF (${unassessed}) ${flag} = $SYSMIS.`] : []),
    `IF (${breach}) ${flag} = 1.`,
    spssFlagLabel(flag, label),
    'EXECUTE.',
  ]
}

function renderRangeCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  const untested = untestedChecks(step, context.variablesByName)

  findStepVariables(step, context.variablesByName).forEach((variable) => {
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
          spssComment,
        ),
      )
      return
    }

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
      context.coverage.adaptation(step, variable.name, { code: 'no_limits' })
      const message = `Range check "${step.id}" has no min or max for "${variable.name}".`
      context.warnings.push(message)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    const flag = context.names.forVariable('range', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...flagLines(
        flag,
        `Flag: ${variable.name} outside expected range`,
        joinTests('spss18', 'and', [
          context.tests.present(variable.name),
          joinTests('spss18', 'or', conditions),
        ]),
        context.tests.missing(variable.name),
      ),
    )
  })

  return lines.join('\n')
}

function renderDomainCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const allowedValues = allowedDomainValues(step, variable)

    if (allowedValues.length === 0) {
      context.coverage.adaptation(step, variable.name, {
        code: 'no_allowed_values',
      })
      const message = `Domain check "${step.id}" has no allowed values for "${variable.name}".`
      context.warnings.push(message)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    const flag = context.names.forVariable('domain', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...flagLines(
        flag,
        `Flag: ${variable.name} outside allowed domain`,
        joinTests('spss18', 'and', [
          context.tests.present(variable.name),
          `NOT ANY(${variable.name}, ${formatSpssList(allowedValues)})`,
        ]),
        context.tests.missing(variable.name),
      ),
    )
  })

  return lines.join('\n')
}

function renderOutlierFlag(step: CleaningStep, context: RenderContext): string {
  const method = normalizeMethodName(step.parameters.method) ?? 'tukey'
  const lines = [renderSpssStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    if (!isContinuousOutlierVariable(variable)) {
      context.coverage.unavailable(step, variable.name, {
        code: 'outlier_type',
      })
      const message = `Outlier method "${method}" is only rendered for continuous or count variables; "${variable.name}" is ${variable.type}.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
      return
    }

    if (['mad', 'mad_robust', 'tukey', 'tukey_fences'].includes(method)) {
      const message = `SPSS v18 ${method} outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    }

    if (method === 'mad' || method === 'mad_robust') {
      context.coverage.executable(
        step,
        variable.name,
        context.names.forVariable('mad', step, variable.name),
      )
      lines.push(...renderMadOutlier(step, variable, context))
      return
    }

    if (method === 'tukey' || method === 'tukey_fences') {
      context.coverage.executable(
        step,
        variable.name,
        context.names.forVariable('tukey', step, variable.name),
      )
      lines.push(...renderTukeyOutlier(step, variable, context))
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
            spssComment,
          ),
        ),
    )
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

  if (typeof step.parameters.ruleName === 'string') {
    lines.push(
      spssComment(
        rendererComment(context.commentLanguage, 'comment.ruleName', {
          name: sanitizeCommentText(step.parameters.ruleName),
        }),
      ),
    )
  }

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
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Structural-missing step "${step.id}" has no condition; review the Cleaning Plan notes manually.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
    lines.push(...renderAdaptationNote(context, step.id, resolved, spssComment))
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
    spssComment(
      rendererComment(context.commentLanguage, 'comment.structuralCondition', {
        condition,
      }),
    ),
    ...flagLines(
      flag,
      `Flag: ${targetVariable.name} present when structurally missing`,
      joinTests('spss18', 'and', [
        context.tests.present(targetVariable.name),
        translateCondition(resolved.condition, true, 'spss18', context.tests),
      ]),
      unassessed(context, 'spss18', resolved.condition),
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
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Skip-pattern step "${step.id}" has no applicability condition; review the questionnaire routing manually.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
    lines.push(...renderAdaptationNote(context, step.id, resolved, spssComment))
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
    spssComment(
      rendererComment(context.commentLanguage, 'comment.applicableWhen', {
        condition,
      }),
    ),
    ...flagLines(
      flag,
      `Flag: ${targetVariable.name} present outside skip pattern`,
      joinTests('spss18', 'and', [
        context.tests.present(targetVariable.name),
        translateCondition(resolved.condition, false, 'spss18', context.tests),
      ]),
      unassessed(context, 'spss18', resolved.condition),
    ),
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
    context.coverage.adaptation(step, undefined, { code: 'no_condition' })
    const message = `Consistency check "${step.id}" has no condition; no executable flag was generated.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, undefined, resolved.problem)
    lines.push(...renderAdaptationNote(context, step.id, resolved, spssComment))
    return lines.join('\n')
  }

  const condition = resolved.text

  const flag = context.names.forStep('consistency', step)
  context.coverage.executable(step, undefined, flag)

  lines.push(
    spssComment(
      rendererComment(context.commentLanguage, 'comment.flagCondition', {
        condition,
      }),
    ),
    ...flagLines(
      flag,
      `Flag: consistency review for ${step.id}`,
      translateCondition(resolved.condition, true, 'spss18', context.tests),
      unassessed(context, 'spss18', resolved.condition),
    ),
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
    context.coverage.adaptation(step, undefined, { code: 'no_identifier' })
    const message = `Duplicate ID check "${step.id}" has no identifier variables.`
    context.warnings.push(message)
    lines.push(spssComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const byVariables = variables.map((variable) => variable.name).join(' ')

  if (step.parameters.checkDuplicates === false) {
    const missing = context.names.forStep('missing_id', step)
    context.coverage.executable(step, undefined, missing)
    lines.push(
      spssComment(
        rendererComment(context.commentLanguage, 'comment.identifierOnly'),
      ),
      ...flagLines(
        missing,
        `Flag: blank identifier in ${byVariables}`,
        joinTests(
          'spss18',
          'or',
          variables.map((variable) => context.tests.missing(variable.name)),
        ),
      ),
    )
    return lines.join('\n')
  }

  const flag = context.names.forStep('duplicate', step)
  const firstFlag = context.names.forStep('duplicate_first', step)
  const lastFlag = context.names.forStep('duplicate_last', step)

  const missingId = context.names.forStep('missing_id', step)
  const order = context.names.scratch('row_order')
  const anyBlank = joinTests(
    'spss18',
    'or',
    variables.map((variable) => context.tests.missing(variable.name)),
  )

  context.coverage.executable(step, undefined, missingId, flag)
  lines.push(
    spssComment(
      rendererComment(
        context.commentLanguage,
        'comment.duplicateNoDelete.spss',
      ),
    ),
    `COMPUTE ${order} = $CASENUM.`,
    ...flagLines(
      missingId,
      `Flag: blank identifier in ${byVariables}`,
      anyBlank,
    ),
    `SORT CASES BY ${byVariables}.`,
    `MATCH FILES FILE=* /BY ${byVariables} /FIRST=${firstFlag} /LAST=${lastFlag}.`,
    `NUMERIC ${flag} (F1.0).`,
    `COMPUTE ${flag} = (${firstFlag} = 0 OR ${lastFlag} = 0).`,
    `IF (${missingId} = 1) ${flag} = $SYSMIS.`,
    spssFlagLabel(flag, `Flag: duplicate identifier for ${byVariables}`),
    'EXECUTE.',
    `SORT CASES BY ${order}.`,
    'EXECUTE.',
    `DELETE VARIABLES ${order} ${firstFlag} ${lastFlag}.`,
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

  if (createsIndicators(step)) {
    variables.forEach((variable) => {
      lines.push(
        ...flagLines(
          context.names.forVariable('missing_indicator', step, variable.name),
          `Indicator: ${variable.name} is missing`,
          context.tests.missing(variable.name),
        ),
      )
    })
  }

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

  const substituted = substitutedImputation(
    step,
    'SPSS MULTIPLE IMPUTATION with METHOD=AUTO',
  )

  if (substituted) {
    context.warnings.push(`Step "${step.id}": ${substituted}`)
    lines.push(
      spssComment(rendererWarning(context.commentLanguage, substituted)),
    )
  }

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

    if (context.recordKey.has(variable.name)) {
      const message = `Record key variable "${variable.name}" was excluded from imputation.`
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

  context.coverage.example(step)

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

// SPSS v18 has no command that gives type 7 quantiles, so they are read from
// the sorted file. The record order is restored and the working variables are
// deleted afterwards.
function outlierWork(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
) {
  const { names } = context
  const name = (kind: VariableNameKind) =>
    names.forVariable(kind, step, variable.name)
  const order = names.scratch('row_order')
  const group = names.scratch('work_group')
  const valid = names.scratch('work_valid')
  const values = name('values')
  const count = name('n_valid')
  const sortBy = (column: string) => [
    `SORT CASES BY ${valid} (D) ${column} (A).`,
    'EXECUTE.',
  ]
  // Type 7: linear interpolation between the values at and above (n-1)p+1.
  const quantile = (column: string, p: number, target: string) => {
    const position = names.scratch('work_position')
    const low = names.scratch('work_low')
    const high = names.scratch('work_high')
    const lowAll = names.scratch('work_low_all')
    const highAll = names.scratch('work_high_all')

    return [
      `COMPUTE ${position} = (${count} - 1) * ${p} + 1.`,
      `COMPUTE ${low} = $SYSMIS.`,
      `COMPUTE ${high} = $SYSMIS.`,
      `IF ($CASENUM = TRUNC(${position})) ${low} = ${column}.`,
      `IF ($CASENUM = MIN(TRUNC(${position}) + 1, ${count})) ${high} = ${column}.`,
      'EXECUTE.',
      `AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=${group} /${lowAll}=MAX(${low}) /${highAll}=MAX(${high}).`,
      `COMPUTE ${target} = ${lowAll} + (${position} - TRUNC(${position})) * (${highAll} - ${lowAll}).`,
      'EXECUTE.',
      `DELETE VARIABLES ${position} ${low} ${high} ${lowAll} ${highAll}.`,
    ]
  }

  return {
    name,
    values,
    count,
    sortBy,
    quantile,
    start: [
      spssComment(
        rendererComment(context.commentLanguage, 'outlier.rule', {
          variable: variable.name,
        }),
      ),
      `COMPUTE ${order} = $CASENUM.`,
      `COMPUTE ${group} = 1.`,
      `COMPUTE ${values} = ${variable.name}.`,
      `COMPUTE ${valid} = NOT MISSING(${values}).`,
      'EXECUTE.',
      `AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=${group} /${count}=NU(${values}).`,
    ],
    finish: (
      flag: string,
      label: string,
      ok: string,
      spread: string,
      outside: string,
      statistics: string[],
    ) => [
      `COMPUTE ${ok} = 0.`,
      `IF (${count} >= 20 AND ${spread} > 0) ${ok} = 1.`,
      ...flagLines(
        flag,
        label,
        `(${ok} = 1) AND (NOT MISSING(${variable.name})) AND (${outside})`,
        `(${ok} = 0) OR (MISSING(${variable.name}))`,
      ),
      `DO IF ($CASENUM = 1 AND ${ok} = 0).`,
      `  PRINT /${quoteSpssString(
        rendererComment(context.commentLanguage, 'outlier.notAssessed', {
          variable: variable.name,
        }),
      )}.`,
      'END IF.',
      'EXECUTE.',
      `SORT CASES BY ${order}.`,
      'EXECUTE.',
      `DELETE VARIABLES ${[order, group, valid, values, count, ok, ...statistics].join(' ')}.`,
    ],
  }
}

function renderMadOutlier(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
): string[] {
  const threshold = numberParameter(step, 'threshold') ?? 3.5
  const work = outlierWork(step, variable, context)
  const median = work.name('median')
  const mad = work.name('mad_value')
  const deviation = work.name('absdev')

  return [
    ...work.start,
    ...work.sortBy(work.values),
    ...work.quantile(work.values, 0.5, median),
    `COMPUTE ${deviation} = ABS(${work.values} - ${median}).`,
    ...work.sortBy(deviation),
    ...work.quantile(deviation, 0.5, mad),
    `COMPUTE ${mad} = ${mad} * 1.4826.`,
    ...work.finish(
      work.name('mad'),
      `Flag: ${variable.name} possible MAD outlier`,
      work.name('mad_ok'),
      mad,
      `ABS(${variable.name} - ${median}) / ${mad} > ${threshold}`,
      [median, deviation, mad],
    ),
  ]
}

function renderTukeyOutlier(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
): string[] {
  const multiplier = numberParameter(step, 'multiplier') ?? 1.5
  const work = outlierWork(step, variable, context)
  const [q1, q3, iqr, lower, upper] = (
    ['q1', 'q3', 'iqr', 'lower', 'upper'] as const
  ).map(work.name)

  return [
    ...work.start,
    ...work.sortBy(work.values),
    ...work.quantile(work.values, 0.25, q1),
    ...work.quantile(work.values, 0.75, q3),
    `COMPUTE ${iqr} = ${q3} - ${q1}.`,
    `COMPUTE ${lower} = ${q1} - ${multiplier} * ${iqr}.`,
    `COMPUTE ${upper} = ${q3} + ${multiplier} * ${iqr}.`,
    ...work.finish(
      work.name('tukey'),
      `Flag: ${variable.name} possible Tukey outlier`,
      work.name('tukey_ok'),
      iqr,
      `${variable.name} < ${lower} OR ${variable.name} > ${upper}`,
      [q1, q3, iqr, lower, upper],
    ),
  ]
}
