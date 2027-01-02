import {
  DEFAULT_ACTIONS,
  TARGET_LANGUAGES,
  stepRuleIds,
  VARIABLE_ROLES,
  VARIABLE_TYPES,
  validateCleaningPlan,
  type CleaningPlan,
  type CleaningStep,
  type CleaningStepType,
  type RendererCapabilityMatrix,
  type SurveyVariable,
  type TargetLanguage,
  type ValidationResult,
} from '../../core'
import {
  parseCsvDictionary,
  parseDdiXmlDictionary,
  parseExcelDictionary,
  parseSpssSavMetadata,
  parseStataDtaMetadata,
  type DictionaryImportResult,
} from '../../importers'
import {
  renderPythonScript,
  renderRScript,
  renderSpssScript,
  renderStataDoFile,
  type RenderedScript,
} from '../../renderers'
import {
  ruleWarningsFromStep,
  translate,
  translateKnownMessage,
  translateRuleLabel,
  translateStepRationale,
  translateWithFallback,
  type LanguageCode,
  type Translator,
} from '../../i18n'
import {
  createCleaningStepsFromRules,
  createPlanLevelCleaningStep,
  defaultMethodologyPreset,
  getApplicableRules,
  getMethodologyPresetDefinition,
  getBlockedRules,
  getRecommendedPlanRules,
  getRuleBlock,
  isRuleSelectedByPreset,
  loadDefaultCitations,
  loadDefaultRules,
  type CleaningRule,
  type MethodologyPresetId,
  type RuleEngineContext,
} from '../../rules'
import { demoHouseholdDictionaryCsv } from './demoDictionary'
import {
  consistencyStep,
  emptyRecordChecks,
  IDENTIFIER_RULE_ID,
  keyStep,
  planRecord,
} from './recordChecks'
import {
  coverageSections,
  markdownText,
  recordSections,
  selectionSections,
  stepTypeKey,
  type SummaryReview,
} from './summaryReport'
import type {
  DownloadArtifact,
  PlanIdentity,
  ProjectMetadata,
  RecordChecks,
  RenderedScriptsByLanguage,
  RuleReviewItem,
  SelectedRuleIdsByVariable,
  WorkflowStep,
} from './workflowTypes'

export const workflowSteps: WorkflowStep[] = [
  { id: 'project', label: 'Project' },
  { id: 'metadata', label: 'Metadata' },
  { id: 'variables', label: 'Variables' },
  { id: 'rules', label: 'Rules' },
  { id: 'plan', label: 'Cleaning Plan' },
  { id: 'syntax', label: 'Syntax' },
  { id: 'export', label: 'Export' },
]

export const languageLabels: Record<TargetLanguage, string> = {
  spss18: 'SPSS v18',
  stata14: 'Stata v14',
  r: 'R',
  python: 'Python',
}

export const scriptExtensions: Record<TargetLanguage, string> = {
  spss18: 'sps',
  stata14: 'do',
  r: 'R',
  python: 'py',
}

export const supportedVariableTypes = VARIABLE_TYPES
export const supportedVariableRoles = VARIABLE_ROLES
export const supportedDefaultActions = DEFAULT_ACTIONS

export function createInitialProjectMetadata(): ProjectMetadata {
  return {
    surveyName: 'Household survey cleaning project',
    countryOrOrganisation: '',
    surveyYear: '',
    notes: '',
    methodologyPreset: defaultMethodologyPreset,
    targetLanguages: [...TARGET_LANGUAGES],
  }
}

export function importDemoDictionary(): DictionaryImportResult {
  return importCsvDictionaryText(
    demoHouseholdDictionaryCsv,
    'demo household dictionary',
  )
}

export function importCsvDictionaryText(
  csvText: string,
  sourceName = 'pasted CSV dictionary',
): DictionaryImportResult {
  return parseCsvDictionary(csvText, { sourceName })
}

export function importExcelDictionaryBytes(
  bytes: ArrayBuffer | Uint8Array,
  sourceName = 'uploaded Excel dictionary',
): DictionaryImportResult {
  return parseExcelDictionary(bytes, { sourceName })
}

export function importDdiXmlDictionaryText(
  xmlText: string,
  sourceName = 'uploaded DDI XML dictionary',
): DictionaryImportResult {
  return parseDdiXmlDictionary(xmlText, { sourceName })
}

export function importStataDtaMetadataBytes(
  bytes: ArrayBuffer | Uint8Array,
  sourceName = 'uploaded Stata DTA file',
): DictionaryImportResult {
  return parseStataDtaMetadata(bytes, { sourceName })
}

export function importSpssSavMetadataBytes(
  bytes: ArrayBuffer | Uint8Array,
  sourceName = 'uploaded SPSS SAV file',
): DictionaryImportResult {
  return parseSpssSavMetadata(bytes, { sourceName })
}

export function updateVariableTypeRole(
  variables: SurveyVariable[],
  variableName: string,
  patch: Partial<Pick<SurveyVariable, 'type' | 'role'>>,
): SurveyVariable[] {
  return variables.map((variable) =>
    variable.name === variableName
      ? {
          ...variable,
          type: patch.type ?? variable.type,
          role: patch.role ?? variable.role,
          sourceMetadata: {
            ...variable.sourceMetadata,
            notes: [
              ...(variable.sourceMetadata?.notes ?? []),
              `User correction: type=${patch.type ?? variable.type}; role=${patch.role ?? variable.role}`,
            ],
          },
        }
      : variable,
  )
}

export function buildRuleEngineContext(
  project: ProjectMetadata,
): RuleEngineContext {
  return {
    surveyName: project.surveyName,
    methodologyPreset: project.methodologyPreset,
    targetLanguages: project.targetLanguages,
    strictnessLevel: 'standard',
    imputationAllowed: true,
    availableAuxiliaryVariables: [],
  }
}

export function getRuleReviewItems(
  variables: SurveyVariable[],
  context: RuleEngineContext,
  selectedRuleIdsByVariable: SelectedRuleIdsByVariable = {},
): RuleReviewItem[] {
  return variables.map((variable) => {
    const recommendedRules = getPresetRuleOptions(variable, context)
    const selectedRuleIds =
      selectedRuleIdsByVariable[variable.name] ??
      getDefaultSelectedRuleIdsForPreset(recommendedRules, context)

    return {
      variable,
      recommendedRules,
      selectedRuleIds,
      blockedRules: getBlockedRules(variable, context),
    }
  })
}

export function createDefaultSelectedRuleIds(
  variables: SurveyVariable[],
  context: RuleEngineContext,
): SelectedRuleIdsByVariable {
  return Object.fromEntries(
    getRuleReviewItems(variables, context).map((item) => [
      item.variable.name,
      getDefaultSelectedRuleIdsForPreset(item.recommendedRules, context),
    ]),
  )
}

export function createCleaningPlanFromSelectedRules(
  project: ProjectMetadata,
  variables: SurveyVariable[],
  selectedRuleIdsByVariable: SelectedRuleIdsByVariable,
  context: RuleEngineContext,
  identity?: PlanIdentity,
  checks: RecordChecks = emptyRecordChecks(),
): CleaningPlan {
  const rules = loadDefaultRules()
  const ruleById = new Map(rules.map((rule) => [rule.id, rule]))
  const variableSteps = variables.flatMap((variable) => {
    const selectedRules = (selectedRuleIdsByVariable[variable.name] ?? [])
      .map((ruleId) => ruleById.get(ruleId))
      .filter((rule): rule is CleaningRule => Boolean(rule))

    // A preset may have selected a rule that the key now protects against.
    const keyContext = { ...context, recordKey: checks.keyNames }
    const allowed = selectedRules.filter(
      (rule) =>
        getRuleBlock(variable, rule, keyContext)?.code !==
        'record_key_imputation',
    )

    return createCleaningStepsFromRules(variable, allowed, context)
  })
  const planRules = getRecommendedPlanRules(rules, context)
  const planSteps = planRules.map((rule) =>
    createPlanLevelCleaningStep(rule, variables),
  )
  const record = planRecord(checks, project.methodologyPreset)
  const identifierRule = ruleById.get(IDENTIFIER_RULE_ID)!
  const recordSteps = [
    ...(record.duplicateCheck === 'included'
      ? [keyStep(record.key!, identifierRule)]
      : []),
    ...checks.rules.map(consistencyStep),
  ]
  const steps = declarationsFirst(
    dedupeSteps([...variableSteps, ...recordSteps, ...planSteps]),
  )
  const citationKeys = unique(steps.flatMap((step) => step.citationKeys))
  const usedRuleIds = new Set(steps.flatMap(stepRuleIds))
  const usedRules = rules.filter((rule) => usedRuleIds.has(rule.id))

  return {
    // Without a project, as in tests, the survey name stands in.
    id: identity
      ? `project-${identity.projectId}`
      : `${slugify(project.surveyName || 'cleaning-plan')}-wizard-plan`,
    metadata: {
      title: project.surveyName || 'Draft survey cleaning plan',
      description: buildPlanDescription(project),
      createdAt: identity?.createdAt ?? new Date().toISOString(),
      version: '0.1.0',
      ...(identity
        ? {
            projectRevision: identity.revision,
            contentFingerprint: identity.contentFingerprint,
            ...(identity.checksFingerprint
              ? { checksFingerprint: identity.checksFingerprint }
              : {}),
          }
        : {}),
      assumptions: [
        'This plan was generated from imported metadata and selected rule-library recommendations.',
        `Methodology preset: ${project.methodologyPreset}.`,
        'Generated syntax should be reviewed before production use.',
        'The application proposes checks and syntax only; it does not execute cleaning.',
      ],
    },
    variables,
    record,
    steps,
    citations: loadDefaultCitations().filter((citation) =>
      citationKeys.includes(citation.key),
    ),
    capabilityMatrix: {
      ...buildCapabilityMatrix(usedRules),
      // The checks no rule of the library made.
      ...Object.fromEntries(
        recordSteps.map((step) => [step.type, step.rendererSupport]),
      ),
    },
    notes: [
      `Methodology preset: ${project.methodologyPreset}`,
      ...(project.notes ? [project.notes] : []),
    ],
  }
}

// Every missing-code declaration must run before any step that reads a variable,
// including a condition that reads a variable listed later in the dictionary.
function declarationsFirst(steps: CleaningStep[]): CleaningStep[] {
  const metadataTypes: CleaningStepType[] = [
    'import_declaration',
    'variable_label',
    'value_label',
  ]
  const phase = (step: CleaningStep) =>
    metadataTypes.includes(step.type)
      ? 0
      : step.type === 'missing_value_declaration'
        ? 1
        : 2

  return [...steps].sort((left, right) => phase(left) - phase(right))
}

export function validatePlanForPreview(
  plan: CleaningPlan | undefined,
): ValidationResult | undefined {
  return plan ? validateCleaningPlan(plan) : undefined
}

export function renderScriptsForPlan(
  plan: CleaningPlan,
  targetLanguages: TargetLanguage[],
  language: LanguageCode = 'en',
  build?: string,
): RenderedScriptsByLanguage {
  return Object.fromEntries(
    targetLanguages.map((targetLanguage) => [
      targetLanguage,
      renderScript(plan, targetLanguage, language, build),
    ]),
  )
}

export function createDownloadArtifacts(
  project: ProjectMetadata,
  variables: SurveyVariable[],
  plan: CleaningPlan | undefined,
  validation: ValidationResult | undefined,
  renderedScripts: RenderedScriptsByLanguage,
  language: LanguageCode = 'en',
  review?: SummaryReview,
  build?: string,
  resultsScript?: RenderedScript,
): DownloadArtifact[] {
  const artifacts: DownloadArtifact[] = []
  const projectSlug = slugify(project.surveyName || 'cleaning-plan')

  if (!plan) {
    return artifacts
  }

  artifacts.push({
    id: 'cleaning-plan-json',
    label: 'Cleaning Plan JSON',
    filename: `${projectSlug}-cleaning-plan.json`,
    mimeType: 'application/json',
    content: `${JSON.stringify(withBuild(plan, build), null, 2)}\n`,
  })

  artifacts.push({
    id: 'summary-report',
    label: 'Plain-language summary report',
    filename: `${projectSlug}-summary.md`,
    mimeType: 'text/markdown',
    content: createSummaryReport(
      project,
      variables,
      plan,
      validation,
      language,
      review,
      build,
    ),
  })

  if (validation?.valid) {
    Object.entries(renderedScripts).forEach(([language, script]) => {
      if (!script) {
        return
      }

      artifacts.push({
        id: `${language}-script`,
        label: `${languageLabels[language as TargetLanguage]} script`,
        filename: script.filename,
        mimeType: 'text/plain',
        content: script.content,
      })
    })

    if (resultsScript) {
      artifacts.push({
        id: 'r-results-script',
        label: 'R results script',
        filename: resultsScript.filename,
        mimeType: 'text/plain',
        content: resultsScript.content,
      })
    }
  }

  return artifacts
}

function withBuild(plan: CleaningPlan, build: string | undefined) {
  return build
    ? { ...plan, metadata: { ...plan.metadata, appBuild: build } }
    : plan
}

export function createSummaryReport(
  project: ProjectMetadata,
  variables: SurveyVariable[],
  plan: CleaningPlan | undefined,
  validation: ValidationResult | undefined,
  language: LanguageCode = 'en',
  review?: SummaryReview,
  build?: string,
): string {
  const rules = loadDefaultRules()
  const scripts =
    plan && validation?.valid
      ? project.targetLanguages.map((target) => ({
          target,
          name: languageLabels[target],
          coverage: renderScript(plan, target, language).coverage,
        }))
      : undefined
  const stepLines =
    plan?.steps.map(
      (step, index) =>
        `${index + 1}. ${step.id} (${translate(language, stepTypeKey(step))}) - ${step.variables.join(', ')}: ${
          step.parameters.source === 'analyst'
            ? markdownText(step.rationale)
            : translateStepRationale(language, step)
        }`,
    ) ?? []
  const selectedRuleLines = buildSelectedRuleLines(plan, language)
  const warningLines = [
    ...(validation?.issues.map(
      (issue) => `- ${translateKnownMessage(language, issue.message)}`,
    ) ?? []),
    ...(plan?.steps.flatMap((step) =>
      ruleWarningsFromStep(step).map(
        (warning) =>
          `- ${step.id}: ${translateStepWarning(language, step, warning)}`,
      ),
    ) ?? []),
  ]
  const citationKeys = unique(
    plan?.citations.map((citation) => citation.key) ?? [],
  )
  const presetLines = buildPresetSummaryLines(
    project.methodologyPreset,
    language,
  )

  return [
    `# ${translate(language, 'summary.title')}`,
    '',
    project.surveyName || translate(language, 'summary.defaultTitle'),
    '',
    translate(language, 'summary.notRun'),
    ...(build ? [translate(language, 'summary.build', { build })] : []),
    '',
    `## ${translate(language, 'summary.project')}`,
    `${translate(language, 'summary.country')}: ${project.countryOrOrganisation || translate(language, 'summary.notProvided')}`,
    `${translate(language, 'summary.year')}: ${project.surveyYear || translate(language, 'summary.notProvided')}`,
    `${translate(language, 'summary.importedVariables')}: ${variables.length}`,
    `${translate(language, 'summary.selectedSteps')}: ${plan?.steps.length ?? 0}`,
    '',
    `## ${translate(language, 'summary.methodologyPreset')}`,
    ...presetLines,
    '',
    ...(review ? recordSections(language, review) : []),
    ...coverageSections(language, plan, scripts),
    // Without the record of decisions, only the rules of the plan are known.
    ...(review
      ? selectionSections(language, review, {
          rules: new Map(rules.map((rule) => [rule.id, rule])),
          planRules: getRecommendedPlanRules(rules, review.context),
          presetDefaults: (variable) => {
            const offered = getPresetRuleOptions(variable, review.context)

            return {
              offered: offered.map((rule) => rule.id),
              selected: getDefaultSelectedRuleIdsForPreset(
                offered,
                review.context,
              ),
            }
          },
        })
      : [
          `## ${translate(language, 'summary.selectedRules')}`,
          ...(selectedRuleLines.length > 0
            ? selectedRuleLines
            : [translate(language, 'summary.noRules')]),
          '',
        ]),
    `## ${translate(language, 'summary.cleaningSteps')}`,
    ...(stepLines.length > 0
      ? stepLines
      : [translate(language, 'summary.noSteps')]),
    '',
    `## ${translate(language, 'summary.warnings')}`,
    ...(warningLines.length > 0
      ? warningLines
      : [translate(language, 'summary.noWarnings')]),
    '',
    `## ${translate(language, 'summary.citations')}`,
    citationKeys.length > 0
      ? citationKeys.join(', ')
      : translate(language, 'summary.noCitations'),
    '',
    translate(language, 'summary.review'),
    '',
  ].join('\n')
}

export function getPresetRuleOptions(
  variable: SurveyVariable,
  context: RuleEngineContext,
): CleaningRule[] {
  return getApplicableRules(variable, context).filter(
    (rule) =>
      rule.recommendation !== 'planned' &&
      rule.recommendation !== 'discouraged',
  )
}

export function getDefaultSelectedRuleIdsForPreset(
  rules: CleaningRule[],
  context: RuleEngineContext,
): string[] {
  const preset = context.methodologyPreset ?? defaultMethodologyPreset

  return rules
    .filter((rule) => isRuleSelectedByPreset(rule, preset))
    .map((rule) => rule.id)
}

function buildPresetSummaryLines(
  preset: MethodologyPresetId,
  language: LanguageCode,
): string[] {
  const definition = getMethodologyPresetDefinition(preset)
  const familyList = (families: string[]) =>
    families
      .map((family) => translate(language, `ruleFamily.${family}`))
      .join(', ')

  return [
    `${translate(language, 'summary.presetSelected')}: ${translate(language, `preset.${preset}.name`)}`,
    `${translate(language, 'summary.presetReason')}: ${translate(language, `preset.${preset}.useCase`)}`,
    `${translate(language, 'summary.presetIncluded')}: ${familyList(definition.includedFamilies)}`,
    `${translate(language, 'summary.presetExcluded')}: ${familyList(definition.excludedFamilies)}`,
    translate(language, 'summary.presetReviewRequired'),
  ]
}

export function formatValidationMessages(
  validation: ValidationResult | undefined,
): string[] {
  if (!validation) {
    return []
  }

  return validation.issues.map((issue) => issue.message)
}

export function summarizeValueLabels(
  variable: SurveyVariable,
  t?: Translator,
): string {
  const labels = variable.valueLabels ?? []

  if (labels.length === 0) {
    return t ? t('common.none') : 'None'
  }

  return labels
    .slice(0, 3)
    .map((label) => `${String(label.value)} = ${label.label}`)
    .concat(
      labels.length > 3
        ? [
            t
              ? t('common.more', { count: labels.length - 3 })
              : `${labels.length - 3} more`,
          ]
        : [],
    )
    .join('; ')
}

export function summarizeMissingCodes(
  variable: SurveyVariable,
  t?: Translator,
): string {
  const codes = variable.declaredMissingCodes ?? []

  if (codes.length === 0) {
    return t ? t('common.none') : 'None'
  }

  return codes.map((code) => `${String(code.value)} = ${code.label}`).join('; ')
}

export function summarizeValidRange(
  variable: SurveyVariable,
  t?: Translator,
): string {
  if (!variable.validRange) {
    return t ? t('common.none') : 'None'
  }

  const min =
    variable.validRange.min ?? (t ? t('common.noMinimum') : 'no minimum')
  const max =
    variable.validRange.max ?? (t ? t('common.noMaximum') : 'no maximum')
  return `${String(min)} ${t ? t('common.to') : 'to'} ${String(max)}`
}

export function detectionNotes(
  variable: SurveyVariable,
  t?: Translator,
): string {
  return (
    variable.sourceMetadata?.notes?.join(' ') ??
    (t ? t('variables.noDetectionNotes') : 'No detection notes recorded.')
  )
}

function renderScript(
  plan: CleaningPlan,
  language: TargetLanguage,
  commentLanguage: LanguageCode = 'en',
  build?: string,
): RenderedScript {
  const options = { language: commentLanguage, build }

  switch (language) {
    case 'spss18':
      return renderSpssScript(plan, options)
    case 'stata14':
      return renderStataDoFile(plan, options)
    case 'r':
      return renderRScript(plan, options)
    case 'python':
      return renderPythonScript(plan, options)
    default:
      return renderRScript(plan, options)
  }
}

function buildPlanDescription(project: ProjectMetadata): string {
  const detail = [project.countryOrOrganisation, project.surveyYear].filter(
    Boolean,
  )

  return detail.length > 0
    ? `Draft metadata-driven Cleaning Plan for ${detail.join(', ')}.`
    : 'Draft metadata-driven Cleaning Plan.'
}

function buildCapabilityMatrix(
  rules: CleaningRule[],
): RendererCapabilityMatrix<CleaningStepType> {
  const matrix: RendererCapabilityMatrix<CleaningStepType> = {}

  rules.forEach((rule) => {
    if (!rule.rendererSupport) {
      return
    }

    matrix[rule.generatedStepType] = {
      ...(matrix[rule.generatedStepType] ?? {}),
      ...rule.rendererSupport,
    }
  })

  return matrix
}

function buildSelectedRuleLines(
  plan: CleaningPlan | undefined,
  language: LanguageCode,
): string[] {
  if (!plan) {
    return []
  }

  const rulesById = new Map(loadDefaultRules().map((rule) => [rule.id, rule]))
  const ruleIds = unique(plan.steps.flatMap(stepRuleIds))

  return ruleIds.map((ruleId) => {
    const rule = rulesById.get(ruleId)

    return `- ${rule ? translateRuleLabel(language, rule) : ruleId}`
  })
}

function translateStepWarning(
  language: LanguageCode,
  step: CleaningStep,
  warning: { code: string; message: string },
): string {
  return stepRuleIds(step).reduce(
    (text, ruleId) =>
      translateWithFallback(
        language,
        `rule.${ruleId}.warning.${warning.code}`,
        text,
      ),
    warning.message,
  )
}

export function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'cleaning-plan'
  )
}

function dedupeSteps(steps: CleaningStep[]): CleaningStep[] {
  const seenIds = new Set<string>()

  return steps.filter((step) => {
    if (seenIds.has(step.id)) {
      return false
    }

    seenIds.add(step.id)
    return true
  })
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}
