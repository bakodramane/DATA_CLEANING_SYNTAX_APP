import type {
  CleaningPlan,
  CleaningStep,
  SurveyVariable,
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
  rendererWarning,
  type LanguageCode,
  sanitizeCommentText,
} from '../../i18n'
import {
  allowedDomainValues,
  canImputeVariable,
  createUnsupportedStep,
  defaultImputationPredictors,
  findStepVariables,
  indexVariables,
  isContinuousOutlierVariable,
  isIdentifierVariable,
  MVP_RENDERED_STEP_TYPES,
  normalizeMethodName,
  numberOrStringParameter,
  numberParameter,
  selectsStructuralMissing,
  unique,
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
  formatPythonList,
  formatPythonValue,
  makePythonFilename,
  pythonComment,
  quotePythonString,
  renderPythonPackageSection,
  renderPythonStepComment,
  renderPythonTitleBlock,
} from './helpers'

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
  usesFlags: boolean
}

export function renderPythonScript(
  cleaningPlan: CleaningPlan,
  options: RenderOptions = {},
): RenderedScript {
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
    coverage: createCoverage(cleaningPlan, 'python'),
    usesFlags: false,
  }

  context.tests = createMissingTests('python', {
    variables: context.variablesByName,
    names: context.names,
    language: context.commentLanguage,
    dataFrameName: context.dataFrameName,
    warnings: context.warnings,
  })
  const body = cleaningPlan.steps.map((step) => renderStep(step, context))
  const coverage = context.coverage.result(body)
  const helpers = context.usesFlags ? flagHelper(context) : []
  const sections = [
    renderPythonTitleBlock(
      cleaningPlan,
      options.generatedAt,
      context.commentLanguage,
    ),
    renderScriptStatus(
      coverage,
      'python',
      context.commentLanguage,
      pythonComment,
      options.build,
    ),
    renderPythonPackageSection(dataFrameName, context.commentLanguage),
    renderFlagGuide(context.commentLanguage, '== 1', pythonComment),
    renderOutputNames(context.names, context.commentLanguage, pythonComment),
    context.tests.preamble().join('\n'),
    helpers.join('\n'),
    ...body,
  ]

  return {
    language: 'python',
    filename: options.filename ?? makePythonFilename(cleaningPlan),
    content: `${sections.filter(Boolean).join('\n\n')}\n`,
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
  const unsupportedStep = createUnsupportedStep(step, 'Python')
  context.unsupportedSteps.push(unsupportedStep)
  context.warnings.push(`Step "${step.id}": ${unsupportedStep.reason}`)

  return [
    renderPythonStepComment(step, context.commentLanguage),
    pythonComment(
      rendererWarning(context.commentLanguage, unsupportedStep.reason),
    ),
  ].join('\n')
}

function renderVariableLabels(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const labels = context.names.scratch('variable_labels')

  return [
    renderPythonStepComment(step, context.commentLanguage),
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.pythonVariableLabels'),
    ),
    `${labels} = globals().get("${labels}", {})`,
    `${labels}.update({`,
    ...variables.map(
      (variable) =>
        `    ${quotePythonString(variable.name)}: ${quotePythonString(variable.label)},`,
    ),
    '})',
  ].join('\n')
}

function renderValueLabels(step: CleaningStep, context: RenderContext): string {
  const labels = context.names.scratch('value_labels')
  const lines = [
    renderPythonStepComment(step, context.commentLanguage),
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.pythonValueLabels'),
    ),
    `${labels} = globals().get("${labels}", {})`,
    `${labels}.update({`,
  ]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    if (!variable.valueLabels || variable.valueLabels.length === 0) {
      const message = `Variable "${variable.name}" has no value labels to render.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(`    # ${rendererWarning(context.commentLanguage, message)}`)
      return
    }

    lines.push(`    ${quotePythonString(variable.name)}: {`)
    variable.valueLabels.forEach((label) => {
      lines.push(
        `        ${formatPythonValue(label.value)}: ${quotePythonString(label.label)},`,
      )
    })
    lines.push('    },')
  })

  lines.push('})')
  return lines.join('\n')
}

function renderMissingValueDeclarations(
  step: CleaningStep,
  context: RenderContext,
): string {
  const lines = [renderPythonStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const missingCodes = variable.declaredMissingCodes ?? []

    if (missingCodes.length === 0) {
      const message = `Variable "${variable.name}" has no declared missing codes to render.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
      return
    }

    const values = missingCodes.map((missingCode) => missingCode.value)
    lines.push(
      pythonComment(
        rendererComment(
          context.commentLanguage,
          'comment.declaredMissingCodes',
          {
            variable: variable.name,
            values: values.map(formatPythonValue).join(', '),
          },
        ),
      ),
      pythonComment(
        rendererComment(
          context.commentLanguage,
          'comment.pythonRecodedMissing',
        ),
      ),
      `${context.dataFrameName}[${quotePythonString(variable.name)}] = ${context.dataFrameName}[${quotePythonString(variable.name)}].replace(${formatPythonList(values)}, np.nan)`,
    )
  })

  return lines.join('\n')
}

function flagHelper(context: RenderContext): string[] {
  return [
    `def ${context.names.scratch('make_flag')}(breach, unassessed=None):`,
    '    flag = pd.Series(0, index=breach.index, dtype="Int8")',
    '    if unassessed is not None:',
    '        flag[unassessed] = pd.NA',
    '    flag[breach] = 1',
    '    return flag',
  ]
}

/** The flag rule: a certain breach is 1, else missing if unassessable. */
function flagLines(
  context: RenderContext,
  flag: string,
  breach: string,
  unassessed?: string,
): string[] {
  context.usesFlags = true
  const helper = context.names.scratch('make_flag')

  return [
    `${context.dataFrameName}[${quotePythonString(flag)}] = ${helper}(`,
    `    ${breach},`,
    ...(unassessed ? [`    ${unassessed},`] : []),
    ')',
  ]
}

function renderRangeCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderPythonStepComment(step, context.commentLanguage)]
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
          pythonComment,
        ),
      )
      return
    }

    const min = numberOrStringParameter(step, 'min') ?? variable.validRange?.min
    const max = numberOrStringParameter(step, 'max') ?? variable.validRange?.max
    const series = `${context.dataFrameName}[${quotePythonString(variable.name)}]`
    const conditions = [
      min !== undefined ? `${series} < ${formatPythonValue(min)}` : undefined,
      max !== undefined ? `${series} > ${formatPythonValue(max)}` : undefined,
    ].filter((condition): condition is string => Boolean(condition))

    if (conditions.length === 0) {
      context.coverage.adaptation(step, variable.name, { code: 'no_limits' })
      const message = `Range check "${step.id}" has no min or max for "${variable.name}".`
      context.warnings.push(message)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
      return
    }

    const flag = context.names.forVariable('range', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...flagLines(
        context,
        flag,
        joinTests('python', 'and', [
          context.tests.present(variable.name),
          joinTests('python', 'or', conditions),
        ]),
        context.tests.missing(variable.name),
      ),
    )
  })

  return lines.join('\n')
}

function renderDomainCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderPythonStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const allowedValues = allowedDomainValues(step, variable)

    if (allowedValues.length === 0) {
      context.coverage.adaptation(step, variable.name, {
        code: 'no_allowed_values',
      })
      const message = `Domain check "${step.id}" has no allowed values for "${variable.name}".`
      context.warnings.push(message)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
      return
    }

    const flag = context.names.forVariable('domain', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...flagLines(
        context,
        flag,
        joinTests('python', 'and', [
          context.tests.present(variable.name),
          `~${context.dataFrameName}[${quotePythonString(variable.name)}].isin(${formatPythonList(allowedValues)})`,
        ]),
        context.tests.missing(variable.name),
      ),
    )
  })

  return lines.join('\n')
}

function renderOutlierFlag(step: CleaningStep, context: RenderContext): string {
  const method = normalizeMethodName(step.parameters.method) ?? 'tukey'
  const lines = [renderPythonStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    if (!isContinuousOutlierVariable(variable)) {
      context.coverage.unavailable(step, variable.name, {
        code: 'outlier_type',
      })
      const message = `Outlier method "${method}" is only rendered for continuous or count variables; "${variable.name}" is ${variable.type}.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
      return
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
            pythonComment,
          ),
        ),
    )
    const message = `Outlier method "${method}" is not supported by the current Python renderer; no deletion, capping, or winsorisation code was generated.`
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
  })

  return lines.join('\n')
}

function renderStructuralMissingCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const targetVariable = variables[0]
  const lines = [renderPythonStepComment(step, context.commentLanguage)]
  const partialMessage =
    'Python structural-missing checks are rendered as review flags only; values are not recoded or imputed.'

  if (typeof step.parameters.ruleName === 'string') {
    lines.push(
      pythonComment(
        rendererComment(context.commentLanguage, 'comment.ruleName', {
          name: sanitizeCommentText(step.parameters.ruleName),
        }),
      ),
    )
  }

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    pythonComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (!targetVariable) {
    const message = `Structural-missing step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Structural-missing step "${step.id}" has no condition; review the Cleaning Plan notes manually.`
    context.warnings.push(message)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
    lines.push(
      ...renderAdaptationNote(context, step.id, resolved, pythonComment),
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
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.structuralCondition', {
        condition,
      }),
    ),
    ...flagLines(
      context,
      flag,
      joinTests('python', 'and', [
        context.tests.present(targetVariable.name),
        translateCondition(
          resolved.condition,
          true,
          'python',
          context.tests,
          context.dataFrameName,
        ),
      ]),
      unassessed(context, 'python', resolved.condition),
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
  const lines = [renderPythonStepComment(step, context.commentLanguage)]
  const partialMessage =
    'Python skip-pattern checks use simple applicability conditions and only flag possible routing violations.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    pythonComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (!targetVariable) {
    const message = `Skip-pattern step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Skip-pattern step "${step.id}" has no applicability condition; review the questionnaire routing manually.`
    context.warnings.push(message)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
    lines.push(
      ...renderAdaptationNote(context, step.id, resolved, pythonComment),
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
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.applicableWhen', {
        condition,
      }),
    ),
    ...flagLines(
      context,
      flag,
      joinTests('python', 'and', [
        context.tests.present(targetVariable.name),
        translateCondition(
          resolved.condition,
          false,
          'python',
          context.tests,
          context.dataFrameName,
        ),
      ]),
      unassessed(context, 'python', resolved.condition),
    ),
  )

  return lines.join('\n')
}

function renderConsistencyCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const lines = [renderPythonStepComment(step, context.commentLanguage)]
  const resolved = stepCondition(step, context.variablesByName)
  const partialMessage =
    'Python consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    pythonComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (resolved.status === 'none') {
    context.coverage.adaptation(step, undefined, { code: 'no_condition' })
    const message = `Consistency check "${step.id}" has no condition; no executable flag was generated.`
    context.warnings.push(message)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, undefined, resolved.problem)
    lines.push(
      ...renderAdaptationNote(context, step.id, resolved, pythonComment),
    )
    return lines.join('\n')
  }

  const condition = resolved.text
  const flag = context.names.forStep('consistency', step)
  context.coverage.executable(step, undefined, flag)

  lines.push(
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.flagCondition', {
        condition,
      }),
    ),
    ...flagLines(
      context,
      flag,
      translateCondition(
        resolved.condition,
        true,
        'python',
        context.tests,
        context.dataFrameName,
      ),
      unassessed(context, 'python', resolved.condition),
    ),
  )

  return lines.join('\n')
}

function renderDuplicateIdCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderPythonStepComment(step, context.commentLanguage)]

  if (variables.length === 0) {
    context.coverage.adaptation(step, undefined, { code: 'no_identifier' })
    const message = `Duplicate ID check "${step.id}" has no identifier variables.`
    context.warnings.push(message)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const variableNames = variables.map((variable) => variable.name)

  if (step.parameters.checkDuplicates === false) {
    const missing = context.names.forStep('missing_id', step)
    context.coverage.executable(step, undefined, missing)
    lines.push(
      pythonComment(
        rendererComment(context.commentLanguage, 'comment.identifierOnly'),
      ),
      ...flagLines(
        context,
        missing,
        joinTests('python', 'or', variableNames.map(context.tests.missing)),
      ),
    )
    return lines.join('\n')
  }

  const flag = context.names.forStep('duplicate', step)
  const key = context.names.forStep('duplicate_python_key', step)

  const missingId = context.names.forStep('missing_id', step)
  const anyBlank = joinTests(
    'python',
    'or',
    variableNames.map(context.tests.missing),
  )

  context.coverage.executable(step, undefined, missingId, flag)
  lines.push(
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.duplicateNoDelete'),
    ),
    ...flagLines(context, missingId, anyBlank),
    `${key} = [${variableNames.map(quotePythonString).join(', ')}]`,
    ...flagLines(
      context,
      flag,
      `${context.dataFrameName}.duplicated(subset=${key}, keep=False) & ~(${anyBlank})`,
      anyBlank,
    ),
  )

  return lines.join('\n')
}

function renderMissingnessDiagnosis(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const summary = context.names.scratch('missing_summary')
  const lines = [
    renderPythonStepComment(step, context.commentLanguage),
    `${summary} = pd.DataFrame({"n_missing": {`,
    ...variables.map(
      (variable) =>
        `    ${quotePythonString(variable.name)}: int((${context.tests.missing(variable.name)}).sum()),`,
    ),
    '}})',
    `${summary}["pct_missing"] = ${summary}["n_missing"] / len(${context.dataFrameName}) * 100`,
    `print(${summary})`,
  ]

  if (createsIndicators(step)) {
    variables.forEach((variable) => {
      lines.push(
        ...flagLines(
          context,
          context.names.forVariable('missing_indicator', step, variable.name),
          context.tests.missing(variable.name),
        ),
      )
    })
  }

  return lines.join('\n')
}

function renderImputation(step: CleaningStep, context: RenderContext): string {
  const lines = [
    renderPythonStepComment(step, context.commentLanguage),
    pythonComment(
      rendererWarning(
        context.commentLanguage,
        'IterativeImputer output must be reviewed before production use.',
      ),
    ),
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.pythonSingleDataset'),
    ),
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.pythonPoolingWorkflow'),
    ),
    pythonComment(
      rendererComment(
        context.commentLanguage,
        'comment.pythonImputationExclusions',
      ),
    ),
  ]
  context.warnings.push(
    `Step "${step.id}": Python imputation uses an IterativeImputer example and does not automate Rubin-style pooling.`,
  )

  const substituted = substitutedImputation(
    step,
    'one dataset from scikit-learn IterativeImputer',
  )

  if (substituted) {
    context.warnings.push(`Step "${step.id}": ${substituted}`)
    lines.push(
      pythonComment(rendererWarning(context.commentLanguage, substituted)),
    )
  }

  if (selectsStructuralMissing(step.parameters)) {
    const message =
      'Structural missing values were requested for imputation and have been blocked.'
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
  }

  const imputedVariables = findStepVariables(
    step,
    context.variablesByName,
  ).filter((variable) => {
    if (isIdentifierVariable(variable)) {
      const message = `Identifier variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
      return false
    }

    if (context.recordKey.has(variable.name)) {
      const message = `Record key variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
      return false
    }

    if (isDesignVariable(variable)) {
      const message = `Design variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
      return false
    }

    if (['binary', 'nominal', 'ordinal'].includes(variable.type)) {
      const message = `Categorical variable "${variable.name}" is included in a numeric IterativeImputer example; review encoding and model fit before production use.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        pythonComment(rendererWarning(context.commentLanguage, message)),
      )
    }

    return canImputeVariable(variable)
  })

  if (imputedVariables.length === 0) {
    const message = `Imputation step "${step.id}" has no variables suitable for Python imputation.`
    context.warnings.push(message)
    lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  context.coverage.example(step)

  const imputationVariables = unique([
    ...imputedVariables.map((variable) => variable.name),
    ...defaultImputationPredictors(context.variablesByName, step),
  ])

  const names = context.names
  const list = names.scratch('imputation_variables')
  const copy = names.scratch('data_for_imputation')
  const imputer = names.scratch('imputer')
  const array = names.scratch('imputed_array')
  const completed = names.forStep('completed_data', step)

  lines.push(
    `${list} = [${imputationVariables.map(quotePythonString).join(', ')}]`,
    `${copy} = ${context.dataFrameName}[${list}].copy()`,
    `${imputer} = IterativeImputer(random_state=12345, max_iter=10, sample_posterior=True)`,
    `${array} = ${imputer}.fit_transform(${copy})`,
    `${completed} = ${context.dataFrameName}.copy()`,
    `${completed}[${list}] = ${array}`,
    '',
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.pythonPoolingGuidance'),
    ),
    pythonComment(
      rendererComment(context.commentLanguage, 'comment.pythonNotFullMi'),
    ),
  )

  return lines.join('\n')
}

function renderAuditLog(step: CleaningStep, context: RenderContext): string {
  const lines = [renderPythonStepComment(step, context.commentLanguage)]
  const message =
    'Python audit-log support is partial: this section documents review guidance but does not create a separate audit table.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(
    pythonComment(rendererWarning(context.commentLanguage, message)),
    pythonComment(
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
  const lines = [renderPythonStepComment(step, context.commentLanguage)]
  const message =
    'Python summary-report support is partial: basic summaries are emitted for review, not a publication-ready report.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(pythonComment(rendererWarning(context.commentLanguage, message)))

  if (variables.length > 0) {
    const variableNames = variables.map((variable) => variable.name)
    const list = context.names.scratch('summary_report_variables')
    lines.push(
      `${list} = [${variableNames.map(quotePythonString).join(', ')}]`,
      `print(${context.dataFrameName}[${list}].describe(include="all"))`,
      // Blank text counts as missing, as in the checks.
      `print(${context.dataFrameName}[${list}].apply(${context.tests.helper()}).sum())`,
    )
  } else {
    lines.push(
      pythonComment(
        rendererComment(context.commentLanguage, 'comment.noSummaryVariables'),
      ),
    )
  }

  return lines.join('\n')
}

function outlierValues(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
) {
  const name = (kind: VariableNameKind) =>
    context.names.forVariable(kind, step, variable.name)
  const values = name('values')
  const count = name('n_valid')
  const series = `${context.dataFrameName}[${quotePythonString(variable.name)}]`

  return {
    name,
    values,
    count,
    lines: [
      pythonComment(
        rendererComment(context.commentLanguage, 'outlier.rule', {
          variable: variable.name,
        }),
      ),
      `${values} = pd.to_numeric(${series}.mask(${context.tests.missing(variable.name)}))`,
      `${count} = int(${values}.count())`,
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
    `if not ${ok}:`,
    `    print(${quotePythonString(note)})`,
    ...flagLines(
      context,
      flag,
      `${ok} & ${values}.notna() & (${outside})`,
      `${values}.isna() | (not ${ok})`,
    ),
  ]
}

function renderTukeyOutlier(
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
    ...lines,
    `${q1} = ${values}.quantile(0.25)`,
    `${q3} = ${values}.quantile(0.75)`,
    `${iqr} = ${q3} - ${q1}`,
    `${lower} = ${q1} - ${multiplier} * ${iqr}`,
    `${upper} = ${q3} + ${multiplier} * ${iqr}`,
    `${ok} = bool(${count} >= 20 and ${iqr} > 0)`,
    ...outlierFlagLines(
      context,
      variable,
      context.names.forVariable('tukey', step, variable.name),
      values,
      ok,
      `(${values} < ${lower}) | (${values} > ${upper})`,
    ),
  ]
}

function renderMadOutlier(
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
    ...lines,
    `${median} = ${values}.median()`,
    `${mad} = (${values} - ${median}).abs().median() * 1.4826`,
    `${ok} = bool(${count} >= 20 and ${mad} > 0)`,
    ...outlierFlagLines(
      context,
      variable,
      context.names.forVariable('mad', step, variable.name),
      values,
      ok,
      `(${values} - ${median}).abs() / ${mad} > ${threshold}`,
    ),
  ]
}
