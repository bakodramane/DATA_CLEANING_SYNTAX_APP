import type {
  CleaningPlan,
  CleaningStep,
  SurveyVariable,
  VariableValue,
  StepRequiringAdaptation,
} from '../../core'
import { isDesignVariable, stepCondition, untestedChecks } from '../../core'
import { renderAdaptationNote, translateCondition } from '../conditions'
import {
  createMissingTests,
  isTextColumn,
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
  sanitizeCommentText,
  type LanguageCode,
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
  isStataExtendedMissingValue,
  MVP_RENDERED_STEP_TYPES,
  normalizeMethodName,
  numberOrStringParameter,
  numberParameter,
  renderUnusableNames,
  selectsStructuralMissing,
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
  formatStataList,
  formatStataValue,
  makeStataFilename,
  quoteStataString,
  stataLiteralText,
  renderStataStepComment,
  renderStataTitleBlock,
  stataComment,
  stataInList,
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
  imputation: {
    variables: Map<string, SurveyVariable>
    predictors: Set<string>
  }
}

export function renderStataDoFile(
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
    coverage: createCoverage(cleaningPlan, 'stata14'),
    imputation: { variables: new Map(), predictors: new Set() },
  }

  context.tests = createMissingTests('stata14', {
    variables: context.variablesByName,
    names: context.names,
    language: context.commentLanguage,
    warnings: context.warnings,
  })
  const body = cleaningPlan.steps.map((step) => renderStep(step, context))
  const coverage = context.coverage.result(body)
  const sections = [
    renderStataTitleBlock(
      cleaningPlan,
      options.generatedAt,
      context.commentLanguage,
    ),
    renderScriptStatus(
      coverage,
      'stata14',
      context.commentLanguage,
      stataComment,
      options.build,
    ),
    renderUnusableNames(cleaningPlan, context, 'Stata', stataComment),
    renderFlagGuide(context.commentLanguage, '== 1', stataComment),
    renderOutputNames(context.names, context.commentLanguage, stataComment),
    context.tests.preamble().join('\n'),
    ...body,
    renderImputationRun(context),
  ]

  return {
    language: 'stata14',
    filename: options.filename ?? makeStataFilename(cleaningPlan),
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
  const unsupportedStep = createUnsupportedStep(step, 'Stata v14')
  context.unsupportedSteps.push(unsupportedStep)
  context.warnings.push(`Step "${step.id}": ${unsupportedStep.reason}`)

  return [
    renderStataStepComment(step, context.commentLanguage),
    stataComment(
      rendererWarning(context.commentLanguage, unsupportedStep.reason),
    ),
  ].join('\n')
}

function renderVariableLabels(
  step: CleaningStep,
  context: RenderContext,
): string {
  return [
    renderStataStepComment(step, context.commentLanguage),
    ...findStepVariables(step, context.variablesByName).flatMap((variable) =>
      changedLabelWarning(step, variable, [variable.label], context),
    ),
    ...findStepVariables(step, context.variablesByName).map(
      (variable) =>
        `label variable ${variable.name} ${quoteStataString(variable.label)}`,
    ),
  ].join('\n')
}

function renderValueLabels(step: CleaningStep, context: RenderContext): string {
  const lines = [renderStataStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    if (!variable.valueLabels || variable.valueLabels.length === 0) {
      const message = `Variable "${variable.name}" has no value labels to render.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
      return
    }

    // Stata labels only integers and .a to .z, and only numeric variables.
    const labelled =
      variable.type === 'string'
        ? []
        : variable.valueLabels.filter(({ value }) => isStataLabelValue(value))
    const others = variable.valueLabels.filter(
      (label) => !labelled.includes(label),
    )

    if (others.length > 0) {
      const message = `Stata cannot attach some value labels of "${variable.name}"; they are listed in a comment.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
        stataComment(
          rendererComment(context.commentLanguage, 'comment.stataUnlabelled', {
            variable: variable.name,
            labels: sanitizeCommentText(
              others
                .map(({ value, label }) => `${value} = ${label}`)
                .join('; '),
            ),
          }),
        ),
      )
    }

    if (labelled.length === 0) {
      return
    }

    const labelName = context.names.forVariable(
      'value_label',
      step,
      variable.name,
    )
    const labelPairs = labelled
      .map(
        (label) =>
          `${formatStataValue(label.value)} ${quoteStataString(label.label)}`,
      )
      .join(' ')
    const attach = `label values ${variable.name} ${labelName}`

    lines.push(
      ...changedLabelWarning(
        step,
        variable,
        labelled.map(({ label }) => label),
        context,
      ),
      `label define ${labelName} ${labelPairs}, replace`,
      // Unless the dictionary says the column is numeric, Stata looks.
      ...(isTextColumn(variable) === false
        ? [attach]
        : [
            `capture confirm numeric variable ${variable.name}`,
            'if _rc == 0 {',
            `    ${attach}`,
            '}',
          ]),
    )
  })

  return lines.join('\n')
}

/** Says so when a label in the script is not the one in the dictionary. */
function changedLabelWarning(
  step: CleaningStep,
  variable: SurveyVariable,
  labels: string[],
  context: RenderContext,
): string[] {
  if (labels.every((label) => stataLiteralText(label) === label)) {
    return []
  }

  const message = `Stata cannot hold some characters of a label of "${variable.name}" exactly; they were replaced.`
  context.warnings.push(`Step "${step.id}": ${message}`)

  return [stataComment(rendererWarning(context.commentLanguage, message))]
}

function isStataLabelValue(value: VariableValue): boolean {
  return (
    typeof value === 'boolean' ||
    Number.isInteger(value) ||
    isStataExtendedMissingValue(value)
  )
}

function renderMissingValueDeclarations(
  step: CleaningStep,
  context: RenderContext,
): string {
  const lines = [renderStataStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const missingCodes = variable.declaredMissingCodes ?? []

    if (missingCodes.length === 0) {
      const message = `Variable "${variable.name}" has no declared missing codes to render.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
      return
    }

    const values = missingCodes.map((missingCode) => missingCode.value)
    const extendedMissingValues = values.filter(isStataExtendedMissingValue)

    if (extendedMissingValues.length > 0) {
      const message = `Stata extended missing values (${formatStataList(extendedMissingValues)}) were detected for "${variable.name}"; review them because mvdecode is intended for declared nonresponse codes.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
    }

    lines.push(
      stataComment(
        rendererComment(
          context.commentLanguage,
          'comment.declaredMissingCodes',
          { variable: variable.name, values: formatStataList(values) },
        ),
      ),
      ...recodeDeclaredCodes(variable, values, context.commentLanguage),
    )
  })

  return lines.join('\n')
}

// mvdecode takes numbers only. Text codes are blanked, which is Stata's missing
// text, as R and Python recode them; the type is looked up when the script runs.
function recodeDeclaredCodes(
  variable: SurveyVariable,
  values: VariableValue[],
  language: LanguageCode,
): string[] {
  const name = variable.name
  const isText = isTextColumn(variable)
  const numeric = values.filter(
    (value) => typeof value !== 'string' || isStataExtendedMissingValue(value),
  )
  const decode =
    numeric.length > 0
      ? [
          stataComment(rendererComment(language, 'comment.stataMvdecode')),
          `mvdecode ${name}, mv(${formatStataList(numeric)})`,
        ]
      : []

  if (isText === false && numeric.length === values.length) {
    return decode
  }

  const indent = (lines: string[]) => lines.map((line) => `    ${line}`)
  const blank = [
    stataComment(
      rendererComment(language, 'comment.stataTextCodes', { variable: name }),
    ),
    `capture confirm string variable ${name}`,
    'if _rc == 0 {',
    `    replace ${name} = "" if ${stataInList(name, values.map(String))}`,
    '}',
  ]

  return decode.length > 0
    ? [...blank, 'else {', ...indent(decode), '}']
    : blank
}

/** The flag rule: a certain breach is 1, else missing if unassessable. */
function flagLines(
  flag: string,
  label: string,
  breach: string,
  unassessed?: string,
): string[] {
  return [
    `generate byte ${flag} = 0`,
    ...(unassessed ? [`replace ${flag} = . if ${unassessed}`] : []),
    `replace ${flag} = 1 if ${breach}`,
    `label variable ${flag} ${quoteStataString(label)}`,
  ]
}

function renderRangeCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderStataStepComment(step, context.commentLanguage)]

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
          stataComment,
        ),
      )
      return
    }

    const min = numberOrStringParameter(step, 'min') ?? variable.validRange?.min
    const max = numberOrStringParameter(step, 'max') ?? variable.validRange?.max
    const conditions = [
      min !== undefined
        ? `${variable.name} < ${formatStataValue(min)}`
        : undefined,
      max !== undefined
        ? `${variable.name} > ${formatStataValue(max)}`
        : undefined,
    ].filter((condition): condition is string => Boolean(condition))

    if (conditions.length === 0) {
      context.coverage.adaptation(step, variable.name, { code: 'no_limits' })
      const message = `Range check "${step.id}" has no min or max for "${variable.name}".`
      context.warnings.push(message)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
      return
    }

    const flag = context.names.forVariable('range', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...flagLines(
        flag,
        `Flag: ${variable.name} outside expected range`,
        joinTests('stata14', 'and', [
          context.tests.present(variable.name),
          joinTests('stata14', 'or', conditions),
        ]),
        context.tests.missing(variable.name),
      ),
    )
  })

  return lines.join('\n')
}

function renderDomainCheck(step: CleaningStep, context: RenderContext): string {
  const lines = [renderStataStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    const allowedValues = allowedDomainValues(step, variable)

    if (allowedValues.length === 0) {
      context.coverage.adaptation(step, variable.name, {
        code: 'no_allowed_values',
      })
      const message = `Domain check "${step.id}" has no allowed values for "${variable.name}".`
      context.warnings.push(message)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
      return
    }

    // A text column cannot be compared with numbers.
    const values =
      variable.type === 'string' ? allowedValues.map(String) : allowedValues
    const flag = context.names.forVariable('domain', step, variable.name)
    context.coverage.executable(step, variable.name, flag)
    lines.push(
      ...flagLines(
        flag,
        `Flag: ${variable.name} outside allowed domain`,
        joinTests('stata14', 'and', [
          context.tests.present(variable.name),
          `!${stataInList(variable.name, values)}`,
        ]),
        context.tests.missing(variable.name),
      ),
    )
  })

  return lines.join('\n')
}

function renderOutlierFlag(step: CleaningStep, context: RenderContext): string {
  const method = normalizeMethodName(step.parameters.method) ?? 'tukey'
  const lines = [renderStataStepComment(step, context.commentLanguage)]

  findStepVariables(step, context.variablesByName).forEach((variable) => {
    if (!isContinuousOutlierVariable(variable)) {
      context.coverage.unavailable(step, variable.name, {
        code: 'outlier_type',
      })
      const message = `Outlier method "${method}" is only rendered for continuous or count variables; "${variable.name}" is ${variable.type}.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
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
            stataComment,
          ),
        ),
    )
    const message = `Outlier method "${method}" is not supported by the current Stata v14 renderer; no deletion, capping, or winsorisation syntax was generated.`
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
  })

  return lines.join('\n')
}

function renderStructuralMissingCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const targetVariable = variables[0]
  const lines = [renderStataStepComment(step, context.commentLanguage)]
  const partialMessage =
    'Stata structural-missing checks are rendered as review flags only; values are not recoded or imputed.'

  if (typeof step.parameters.ruleName === 'string') {
    lines.push(
      stataComment(
        rendererComment(context.commentLanguage, 'comment.ruleName', {
          name: sanitizeCommentText(step.parameters.ruleName),
        }),
      ),
    )
  }

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    stataComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (!targetVariable) {
    const message = `Structural-missing step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Structural-missing step "${step.id}" has no condition; review the Cleaning Plan notes manually.`
    context.warnings.push(message)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
    lines.push(
      ...renderAdaptationNote(context, step.id, resolved, stataComment),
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
    stataComment(
      rendererComment(context.commentLanguage, 'comment.structuralCondition', {
        condition,
      }),
    ),
    ...flagLines(
      flag,
      `Flag: ${targetVariable.name} present when structurally missing`,
      joinTests('stata14', 'and', [
        context.tests.present(targetVariable.name),
        translateCondition(resolved.condition, true, 'stata14', context.tests),
      ]),
      unassessed(context, 'stata14', resolved.condition),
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
  const lines = [renderStataStepComment(step, context.commentLanguage)]
  const partialMessage =
    'Stata skip-pattern checks use simple applicability conditions and only flag possible routing violations.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    stataComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (!targetVariable) {
    const message = `Skip-pattern step "${step.id}" has no target variable to flag.`
    context.warnings.push(message)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const resolved = stepCondition(step, context.variablesByName)

  if (resolved.status === 'none') {
    context.coverage.adaptation(step, targetVariable.name, {
      code: 'no_condition',
    })
    const message = `Skip-pattern step "${step.id}" has no applicability condition; review the questionnaire routing manually.`
    context.warnings.push(message)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, targetVariable.name, resolved.problem)
    lines.push(
      ...renderAdaptationNote(context, step.id, resolved, stataComment),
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
    stataComment(
      rendererComment(context.commentLanguage, 'comment.applicableWhen', {
        condition,
      }),
    ),
    ...flagLines(
      flag,
      `Flag: ${targetVariable.name} present outside skip pattern`,
      joinTests('stata14', 'and', [
        context.tests.present(targetVariable.name),
        translateCondition(resolved.condition, false, 'stata14', context.tests),
      ]),
      unassessed(context, 'stata14', resolved.condition),
    ),
  )

  return lines.join('\n')
}

function renderConsistencyCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const lines = [renderStataStepComment(step, context.commentLanguage)]
  const resolved = stepCondition(step, context.variablesByName)
  const partialMessage =
    'Stata consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.'

  context.warnings.push(`Step "${step.id}": ${partialMessage}`)
  lines.push(
    stataComment(rendererWarning(context.commentLanguage, partialMessage)),
  )

  if (resolved.status === 'none') {
    context.coverage.adaptation(step, undefined, { code: 'no_condition' })
    const message = `Consistency check "${step.id}" has no condition; no executable flag was generated.`
    context.warnings.push(message)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  if (resolved.status === 'requires_adaptation') {
    context.coverage.adaptation(step, undefined, resolved.problem)
    lines.push(
      ...renderAdaptationNote(context, step.id, resolved, stataComment),
    )
    return lines.join('\n')
  }

  const condition = resolved.text

  const flag = context.names.forStep('consistency', step)
  context.coverage.executable(step, undefined, flag)

  lines.push(
    stataComment(
      rendererComment(context.commentLanguage, 'comment.flagCondition', {
        condition,
      }),
    ),
    ...flagLines(
      flag,
      `Flag: consistency review for ${step.id}`,
      translateCondition(resolved.condition, true, 'stata14', context.tests),
      unassessed(context, 'stata14', resolved.condition),
    ),
  )

  return lines.join('\n')
}

function renderDuplicateIdCheck(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [renderStataStepComment(step, context.commentLanguage)]

  if (variables.length === 0) {
    context.coverage.adaptation(step, undefined, { code: 'no_identifier' })
    const message = `Duplicate ID check "${step.id}" has no identifier variables.`
    context.warnings.push(message)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  const byVariables = variables.map((variable) => variable.name).join(' ')

  if (step.parameters.checkDuplicates === false) {
    const missing = context.names.forStep('missing_id', step)
    context.coverage.executable(step, undefined, missing)
    lines.push(
      stataComment(
        rendererComment(context.commentLanguage, 'comment.identifierOnly'),
      ),
      ...flagLines(
        missing,
        `Flag: blank identifier in ${byVariables}`,
        joinTests(
          'stata14',
          'or',
          variables.map((variable) => context.tests.missing(variable.name)),
        ),
      ),
    )
    return lines.join('\n')
  }

  const flag = context.names.forStep('duplicate', step)

  const missingId = context.names.forStep('missing_id', step)
  const copies = context.names.scratch('work_copies')
  const anyBlank = joinTests(
    'stata14',
    'or',
    variables.map((variable) => context.tests.missing(variable.name)),
  )

  context.coverage.executable(step, undefined, missingId, flag)
  lines.push(
    stataComment(
      rendererComment(context.commentLanguage, 'comment.duplicateNoDelete'),
    ),
    ...flagLines(
      missingId,
      `Flag: blank identifier in ${byVariables}`,
      anyBlank,
    ),
    `tempvar ${copies}`,
    `duplicates tag ${byVariables}, generate(\`${copies}')`,
    `generate byte ${flag} = \`${copies}' > 0`,
    `replace ${flag} = . if ${missingId} == 1`,
    `label variable ${flag} ${quoteStataString(`Flag: duplicate identifier for ${byVariables}`)}`,
  )

  return lines.join('\n')
}

function renderMissingnessDiagnosis(
  step: CleaningStep,
  context: RenderContext,
): string {
  const variables = findStepVariables(step, context.variablesByName)
  const lines = [
    renderStataStepComment(step, context.commentLanguage),
    `misstable summarize ${variables.map((variable) => variable.name).join(' ')}`,
  ]

  if (createsIndicators(step)) {
    variables.forEach((variable) => {
      const indicator = context.names.forVariable(
        'missing_indicator',
        step,
        variable.name,
      )
      lines.push(
        `generate byte ${indicator} = ${context.tests.missing(variable.name)}`,
        `label variable ${indicator} ${quoteStataString(`Indicator: ${variable.name} is missing`)}`,
      )
    })
  }

  return lines.join('\n')
}

function renderImputation(step: CleaningStep, context: RenderContext): string {
  const lines = [
    renderStataStepComment(step, context.commentLanguage),
    stataComment(
      rendererComment(context.commentLanguage, 'comment.stataImputationReview'),
    ),
    stataComment(
      rendererComment(
        context.commentLanguage,
        'comment.stataStructuralExclusion',
      ),
    ),
    stataComment(
      rendererComment(
        context.commentLanguage,
        'comment.stataIdentifierExclusion',
      ),
    ),
  ]

  const substituted = substitutedImputation(
    step,
    'chained-equation multiple imputation (mi impute chained)',
  )

  if (substituted) {
    context.warnings.push(`Step "${step.id}": ${substituted}`)
    lines.push(
      stataComment(rendererWarning(context.commentLanguage, substituted)),
    )
  }

  if (selectsStructuralMissing(step.parameters)) {
    const message =
      'Structural missing values were requested for imputation and have been blocked.'
    context.warnings.push(`Step "${step.id}": ${message}`)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
  }

  const imputedVariables = findStepVariables(
    step,
    context.variablesByName,
  ).filter((variable) => {
    if (isIdentifierVariable(variable)) {
      const message = `Identifier variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
      return false
    }

    if (context.recordKey.has(variable.name)) {
      const message = `Record key variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
      return false
    }

    if (isDesignVariable(variable)) {
      const message = `Design variable "${variable.name}" was excluded from imputation.`
      context.warnings.push(`Step "${step.id}": ${message}`)
      lines.push(
        stataComment(rendererWarning(context.commentLanguage, message)),
      )
      return false
    }

    return (
      canImputeVariable(variable) && isNumericForMi(variable, step, context)
    )
  })

  if (imputedVariables.length === 0) {
    const message = `Imputation step "${step.id}" has no variables suitable for Stata mi imputation.`
    context.warnings.push(message)
    lines.push(stataComment(rendererWarning(context.commentLanguage, message)))
    return lines.join('\n')
  }

  context.coverage.example(step)

  imputedVariables.forEach((variable) =>
    context.imputation.variables.set(variable.name, variable),
  )
  defaultImputationPredictors(context.variablesByName, step)
    .filter((name) =>
      isNumericForMi(context.variablesByName.get(name)!, step, context),
    )
    .forEach((name) => context.imputation.predictors.add(name))
  lines.push(
    stataComment(
      rendererComment(context.commentLanguage, 'comment.stataImputationLast', {
        variables: imputedVariables.map(({ name }) => name).join(' '),
      }),
    ),
  )

  return lines.join('\n')
}

// mi stops on a text variable, imputed or predictor.
function isNumericForMi(
  variable: SurveyVariable,
  step: CleaningStep,
  context: RenderContext,
): boolean {
  if (isTextColumn(variable) !== true) {
    return true
  }

  const message = `Text variable "${variable.name}" was left out of the Stata imputation model.`
  const warning = `Step "${step.id}": ${message}`

  if (!context.warnings.includes(warning)) {
    context.warnings.push(warning)
  }

  return false
}

// mi keeps the imputed copies in the data, so one chained model for all the
// imputation steps is run after every check and summary.
function renderImputationRun(context: RenderContext): string {
  const imputed = [...context.imputation.variables.values()]

  if (imputed.length === 0) {
    return ''
  }

  const names = imputed.map(({ name }) => name)
  const predictors = [...context.imputation.predictors].filter(
    (name) => !context.imputation.variables.has(name),
  )
  const terms = imputed
    .map((variable) => `(${stataMiMethod(variable)}) ${variable.name}`)
    .join(' ')
  const right = predictors.length > 0 ? ` = ${predictors.join(' ')}` : ''

  return [
    stataComment(
      rendererComment(context.commentLanguage, 'comment.stataImputationRun'),
    ),
    'mi set mlong',
    `mi register imputed ${names.join(' ')}`,
    ...(predictors.length > 0
      ? [`mi register regular ${predictors.join(' ')}`]
      : []),
    `mi impute chained ${terms}${right}, add(20) rseed(12345)`,
    stataComment(
      rendererComment(context.commentLanguage, 'comment.stataPoolingGuidance'),
    ),
    stataComment('mi estimate: regress outcome income age sex'),
  ].join('\n')
}

function renderAuditLog(step: CleaningStep, context: RenderContext): string {
  const lines = [renderStataStepComment(step, context.commentLanguage)]
  const message =
    'Stata audit-log support is partial: this section documents review guidance but does not create a separate audit table.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(
    stataComment(rendererWarning(context.commentLanguage, message)),
    stataComment(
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
  const lines = [renderStataStepComment(step, context.commentLanguage)]
  const message =
    'Stata summary-report support is partial: basic summaries are emitted for review, not a publication-ready report.'

  context.warnings.push(`Step "${step.id}": ${message}`)
  lines.push(stataComment(rendererWarning(context.commentLanguage, message)))

  if (variables.length > 0) {
    lines.push(
      `summarize ${variables.map((variable) => variable.name).join(' ')}`,
      `misstable summarize ${variables.map((variable) => variable.name).join(' ')}`,
    )
  } else {
    lines.push(
      stataComment(
        rendererComment(context.commentLanguage, 'comment.noSummaryVariables'),
      ),
    )
  }

  return lines.join('\n')
}

// scalar() stops Stata from reading a data column of the same name, or one the
// scalar's name abbreviates, in place of the scalar.
// summarize, detail does not interpolate percentiles as R and pandas do (type
// 7), so quantiles are read from the sorted data and the order is restored.
function outlierWork(
  step: CleaningStep,
  variable: SurveyVariable,
  context: RenderContext,
) {
  const { names } = context
  const name = (kind: VariableNameKind) =>
    names.forVariable(kind, step, variable.name)
  const values = names.scratch('work_value')
  const order = names.scratch('row_order')
  const count = name('n_valid')
  const quantile = (column: string, p: number) => {
    const position = `(scalar(${count}) - 1) * ${p} + 1`
    const low = `\`${column}'[floor(${position})]`
    const high = `\`${column}'[min(floor(${position}) + 1, scalar(${count}))]`

    return `${low} + (${position} - floor(${position})) * (${high} - ${low})`
  }

  return {
    name,
    values,
    quantile,
    sortBy: (column: string) => `sort \`${column}'`,
    start: [
      stataComment(
        rendererComment(context.commentLanguage, 'outlier.rule', {
          variable: variable.name,
        }),
      ),
      `tempvar ${values} ${order}`,
      `generate double \`${values}' = ${variable.name}`,
      `quietly count if !missing(\`${values}')`,
      `scalar ${count} = r(N)`,
      `generate long \`${order}' = _n`,
    ],
    finish: (
      flag: string,
      label: string,
      ok: string,
      spread: string,
      outside: string,
    ) => [
      `sort \`${order}'`,
      `scalar ${ok} = scalar(${count}) >= 20 & !missing(scalar(${spread})) & scalar(${spread}) > 0`,
      `if scalar(${ok}) == 0 {`,
      `    display ${quoteStataString(
        rendererComment(context.commentLanguage, 'outlier.notAssessed', {
          variable: variable.name,
        }),
      )}`,
      '}',
      ...flagLines(
        flag,
        label,
        `(scalar(${ok}) == 1) & (!missing(${variable.name})) & (${outside})`,
        `(scalar(${ok}) == 0) | (missing(${variable.name}))`,
      ),
    ],
  }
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
    work.sortBy(work.values),
    `scalar ${q1} = ${work.quantile(work.values, 0.25)}`,
    `scalar ${q3} = ${work.quantile(work.values, 0.75)}`,
    `scalar ${iqr} = scalar(${q3}) - scalar(${q1})`,
    `scalar ${lower} = scalar(${q1}) - ${multiplier} * scalar(${iqr})`,
    `scalar ${upper} = scalar(${q3}) + ${multiplier} * scalar(${iqr})`,
    ...work.finish(
      work.name('tukey'),
      `Flag: ${variable.name} possible Tukey outlier`,
      work.name('tukey_ok'),
      iqr,
      `${variable.name} < scalar(${lower}) | ${variable.name} > scalar(${upper})`,
    ),
  ]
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
    work.sortBy(work.values),
    `scalar ${median} = ${work.quantile(work.values, 0.5)}`,
    `tempvar ${deviation}`,
    `generate double \`${deviation}' = abs(\`${work.values}' - scalar(${median}))`,
    work.sortBy(deviation),
    `scalar ${mad} = (${work.quantile(deviation, 0.5)}) * 1.4826`,
    ...work.finish(
      work.name('mad'),
      `Flag: ${variable.name} possible MAD outlier`,
      work.name('mad_ok'),
      mad,
      `abs(${variable.name} - scalar(${median})) / scalar(${mad}) > ${threshold}`,
    ),
  ]
}

function stataMiMethod(variable: SurveyVariable): string {
  switch (variable.type) {
    case 'binary':
      return 'logit'
    case 'nominal':
      return 'mlogit'
    case 'ordinal':
      return 'ologit'
    default:
      return 'pmm, knn(5)'
  }
}
