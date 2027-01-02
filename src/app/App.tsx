import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import './App.css'
import type { Translator } from '../i18n'
import type { MethodologyPresetId } from '../rules'
import { useI18n } from '../i18n/useI18n'
import { ChangeNotice } from './components/ChangeNotice'
import { CleaningPlanPreviewStep } from './components/CleaningPlanPreviewStep'
import { ExportStep } from './components/ExportStep'
import { Layout } from './components/Layout'
import { MetadataInputStep } from './components/MetadataInputStep'
import { PresetPreviewDialog } from './components/PresetPreviewDialog'
import { ProjectInfoStep } from './components/ProjectInfoStep'
import { ReplaceWorkDialog } from './components/ReplaceWorkDialog'
import { RuleReviewStep } from './components/RuleReviewStep'
import { SyntaxPreviewStep } from './components/SyntaxPreviewStep'
import { VariableReviewStep } from './components/VariableReviewStep'
import { WarningList } from './components/WarningList'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDownloadArtifacts,
  createInitialProjectMetadata,
  importCsvDictionaryText,
  importDdiXmlDictionaryText,
  importDemoDictionary,
  importExcelDictionaryBytes,
  importSpssSavMetadataBytes,
  importStataDtaMetadataBytes,
  renderScriptsForPlan,
  validatePlanForPreview,
  workflowSteps,
} from './state/appState'
import { BUILD_ID } from './state/buildId'
import {
  editNotice,
  workAtRisk,
  type EditNotice,
  type WorkAtRisk,
} from './state/changes'
import {
  compareSelections,
  correctVariableInState,
  countDecisions,
  createDecisionState,
  deriveRuleSelection,
  discardDecisions,
  importVariables,
  plainVariables,
  removeVariableFromState,
  saveVariableInState,
  setRuleDecision,
} from './state/decisions'
import type {
  ManualVariableFormValues,
  ManualVariableSaveResult,
} from './state/manualEntry'
import {
  contentFingerprint,
  createProjectId,
  trackRevision,
} from './state/project/content'
import type {
  DecisionState,
  ImportState,
  ProjectMetadata,
  WorkflowStepId,
} from './state/workflowTypes'
import type { SurveyVariable } from '../core'

type IncomingImport = Partial<Pick<ImportState, 'csvText'>> &
  Required<Pick<ImportState, 'result'>>

function App() {
  const { language, t } = useI18n()
  const [activeStep, setActiveStep] = useState<WorkflowStepId>('project')
  const [project, setProject] = useState<ProjectMetadata>(
    createInitialProjectMetadata,
  )
  const [importState, setImportState] = useState<ImportState>({ csvText: '' })
  const [decisions, setDecisions] = useState(createDecisionState)
  const variables = useMemo(() => plainVariables(decisions), [decisions])
  const [importError, setImportError] = useState('')
  // Fixed for as long as the project lasts; the revision follows the content.
  const [origin] = useState(() => ({
    projectId: createProjectId(),
    createdAt: new Date().toISOString(),
  }))
  const fingerprint = useMemo(
    () => contentFingerprint({ language, project, decisions }),
    [decisions, language, project],
  )
  const [lastMark, setLastMark] = useState(() => ({
    revision: 1,
    contentFingerprint: fingerprint,
  }))
  const mark = trackRevision(lastMark, fingerprint)
  if (mark !== lastMark) {
    setLastMark(mark)
  }
  const identity = useMemo(
    () => ({
      ...origin,
      revision: mark.revision,
      contentFingerprint: mark.contentFingerprint,
    }),
    [mark.contentFingerprint, mark.revision, origin],
  )
  const context = useMemo(() => buildRuleEngineContext(project), [project])
  const selection = useMemo(
    () => deriveRuleSelection({ ...decisions, context }),
    [context, decisions],
  )
  const cleaningPlan = useMemo(
    () =>
      variables.length > 0
        ? createCleaningPlanFromSelectedRules(
            project,
            variables,
            selection.selectedByName,
            context,
            identity,
          )
        : undefined,
    [context, identity, project, selection, variables],
  )
  const validation = useMemo(
    () => validatePlanForPreview(cleaningPlan),
    [cleaningPlan],
  )
  const renderedScripts = useMemo(
    () =>
      cleaningPlan && validation?.valid
        ? renderScriptsForPlan(
            cleaningPlan,
            project.targetLanguages,
            language,
            BUILD_ID,
          )
        : {},
    [cleaningPlan, language, project.targetLanguages, validation?.valid],
  )
  const downloads = useMemo(
    () =>
      createDownloadArtifacts(
        project,
        variables,
        cleaningPlan,
        validation,
        renderedScripts,
        language,
        { ...selection, context, removed: decisions.removed },
        BUILD_ID,
      ),
    [
      cleaningPlan,
      context,
      decisions.removed,
      language,
      project,
      renderedScripts,
      selection,
      validation,
      variables,
    ],
  )
  const [notice, setNotice] = useState<EditNotice>()
  const [keptWork, setKeptWork] = useState<string[]>()
  const [incoming, setIncoming] = useState<{
    state: IncomingImport
    risk: WorkAtRisk
  }>()
  const [previewPreset, setPreviewPreset] = useState<MethodologyPresetId>()
  const preview = useMemo(
    () =>
      previewPreset
        ? compareSelections(
            { ...decisions, context },
            {
              ...decisions,
              context: buildRuleEngineContext({
                ...project,
                methodologyPreset: previewPreset,
              }),
            },
          )
        : undefined,
    [context, decisions, previewPreset, project],
  )
  // A file is read asynchronously: what it would replace is judged afterwards.
  const latestDecisions = useRef(decisions)
  useEffect(() => {
    latestDecisions.current = decisions
  }, [decisions])
  // After a confirmed replacement the dialog and its opener are gone.
  const [headingRequest, setHeadingRequest] = useState(0)
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>('.step-panel h2')

    if (headingRequest > 0 && heading) {
      heading.tabIndex = -1
      heading.focus()
    }
  }, [headingRequest])
  const completedSteps = completedWorkflowSteps(
    variables,
    cleaningPlan,
    validation?.valid === true,
    downloads.length,
  )

  // A file import leaves the pasted text as it is now.
  const replaceVariables = (state: IncomingImport) => {
    const imported = state.result?.variables ?? []

    setImportState((current) => ({
      csvText: state.csvText ?? current.csvText,
      result: state.result,
    }))
    setDecisions((current) => importVariables(current, imported))
    setNotice(undefined)
    setIncoming(undefined)

    if (imported.length > 0) {
      setActiveStep('variables')
    }
  }

  // Nothing is replaced without variables, or with work at risk unconfirmed.
  const offerImport = (state: IncomingImport) => {
    const current = latestDecisions.current
    const result = state.result!
    setImportError('')
    setKeptWork(undefined)

    if (current.variables.length > 0 && result.variables.length === 0) {
      setKeptWork(result.warnings.map((warning) => warning.message))
      return
    }

    const risk = workAtRisk(current)

    if (risk) {
      setIncoming({ state, risk })
    } else {
      replaceVariables(state)
    }
  }

  const importPastedCsv = () => {
    try {
      offerImport({
        csvText: importState.csvText,
        result: importCsvDictionaryText(importState.csvText),
      })
    } catch (error) {
      setImportError(readErrorMessage(error))
    }
  }

  const loadDemo = () => {
    offerImport({ csvText: '', result: importDemoDictionary() })
  }

  const importFile = async (file: File) => {
    try {
      const fileName = file.name.toLowerCase()
      const result = fileName.endsWith('.xlsx')
        ? importExcelDictionaryBytes(await file.arrayBuffer(), file.name)
        : fileName.endsWith('.xml')
          ? importDdiXmlDictionaryText(await file.text(), file.name)
          : fileName.endsWith('.dta')
            ? importStataDtaMetadataBytes(await file.arrayBuffer(), file.name)
            : fileName.endsWith('.sav')
              ? importSpssSavMetadataBytes(await file.arrayBuffer(), file.name)
              : importCsvDictionaryText(await file.text(), file.name)

      offerImport({ result })
    } catch (error) {
      setKeptWork(undefined)
      setImportError(readErrorMessage(error))
    }
  }

  const changeVariables = (next: DecisionState) => {
    setNotice(editNotice({ ...decisions, context }, { ...next, context }))
    setDecisions(next)
    setImportError('')
    setKeptWork(undefined)
  }

  const correctVariable = (
    variableName: string,
    patch: Partial<Pick<SurveyVariable, 'type' | 'role'>>,
  ) => {
    changeVariables(correctVariableInState(decisions, variableName, patch))
  }

  const saveManualVariableInWorkflow = (
    formValues: ManualVariableFormValues,
    editingName?: string,
  ): ManualVariableSaveResult => {
    const { state, result } = saveVariableInState(
      decisions,
      formValues,
      editingName,
    )

    if (result.messages.length === 0) {
      changeVariables(state)
    }

    return result
  }

  const removeManualVariableFromWorkflow = (variableName: string) => {
    changeVariables(removeVariableFromState(decisions, variableName))
  }

  const applyPreset = (methodologyPreset: MethodologyPresetId) => {
    setProject({ ...project, methodologyPreset })
    setNotice(undefined)
    setPreviewPreset(undefined)
  }

  const selectMethodologyPreset = (methodologyPreset: MethodologyPresetId) => {
    if (variables.length === 0) {
      applyPreset(methodologyPreset)
    } else {
      setPreviewPreset(methodologyPreset)
    }
  }

  const continueWorkflow = () => {
    if (activeStep === 'metadata' && variables.length === 0) {
      setImportError(t('metadata.continueWithoutVariables'))
      return
    }

    setActiveStep(nextStep(activeStep))
  }

  const stepArgs: RenderStepArgs = {
    project,
    setProject,
    importState,
    setImportState,
    importPastedCsv,
    importFile,
    loadDemo,
    importError,
    keptWork,
    notInEffect: selection.overridesNotInEffect,
    removedDecisions: decisions.removed,
    clearDecision: (variableId, ruleId) =>
      setDecisions((current) =>
        setRuleDecision(current, variableId, ruleId, undefined),
      ),
    variables,
    correctVariable,
    saveManualVariable: saveManualVariableInWorkflow,
    removeManualVariable: removeManualVariableFromWorkflow,
    ruleReviews: selection.items,
    decideRule: (variableId, ruleId, selected) =>
      setDecisions((current) =>
        setRuleDecision(
          current,
          variableId,
          ruleId,
          selected ? 'selected' : 'deselected',
        ),
      ),
    selectMethodologyPreset,
    cleaningPlan,
    validation,
    renderedScripts,
    downloads,
    t,
  }

  return (
    <Layout
      activeStep={activeStep}
      completedSteps={completedSteps}
      steps={workflowSteps}
      onSelectStep={setActiveStep}
    >
      <StepContent step={activeStep} args={stepArgs} />
      <ChangeNotice
        notice={
          activeStep === 'metadata' || activeStep === 'variables'
            ? notice
            : undefined
        }
        onDismiss={() => setNotice(undefined)}
      />
      {previewPreset && preview ? (
        <PresetPreviewDialog
          preset={previewPreset}
          comparison={preview}
          decisionCount={countDecisions(decisions)}
          onApply={() => applyPreset(previewPreset)}
          onDiscard={() => {
            setDecisions(discardDecisions)
            applyPreset(previewPreset)
          }}
          onCancel={() => setPreviewPreset(undefined)}
        />
      ) : null}
      {incoming ? (
        <ReplaceWorkDialog
          risk={workAtRisk(decisions) ?? incoming.risk}
          onConfirm={() => {
            replaceVariables(incoming.state)
            setHeadingRequest((count) => count + 1)
          }}
          onCancel={() => setIncoming(undefined)}
        />
      ) : null}
      <div className="step-navigation">
        <button
          className="secondary-button"
          type="button"
          onClick={() => setActiveStep(previousStep(activeStep))}
          disabled={activeStep === 'project'}
        >
          {t('common.back')}
        </button>
        <button
          className="primary-button"
          type="button"
          onClick={continueWorkflow}
          disabled={activeStep === 'export'}
        >
          {t('common.continue')}
        </button>
      </div>
    </Layout>
  )
}

interface RenderStepArgs {
  project: ProjectMetadata
  setProject: (project: ProjectMetadata) => void
  importState: ImportState
  setImportState: Dispatch<SetStateAction<ImportState>>
  importPastedCsv: () => void
  importFile: (file: File) => Promise<void>
  loadDemo: () => void
  importError: string
  keptWork?: string[]
  notInEffect: ReturnType<typeof deriveRuleSelection>['overridesNotInEffect']
  removedDecisions: DecisionState['removed']
  clearDecision: (variableId: string, ruleId: string) => void
  variables: SurveyVariable[]
  correctVariable: (
    variableName: string,
    patch: Partial<Pick<SurveyVariable, 'type' | 'role'>>,
  ) => void
  saveManualVariable: (
    formValues: ManualVariableFormValues,
    editingName?: string,
  ) => ManualVariableSaveResult
  removeManualVariable: (variableName: string) => void
  ruleReviews: ReturnType<typeof deriveRuleSelection>['items']
  decideRule: (variableId: string, ruleId: string, selected: boolean) => void
  selectMethodologyPreset: (methodologyPreset: MethodologyPresetId) => void
  cleaningPlan:
    | ReturnType<typeof createCleaningPlanFromSelectedRules>
    | undefined
  validation: ReturnType<typeof validatePlanForPreview>
  renderedScripts: ReturnType<typeof renderScriptsForPlan>
  downloads: ReturnType<typeof createDownloadArtifacts>
  t: Translator
}

function StepContent({
  step,
  args,
}: {
  step: WorkflowStepId
  args: RenderStepArgs
}) {
  switch (step) {
    case 'project':
      return (
        <ProjectInfoStep project={args.project} onChange={args.setProject} />
      )
    case 'metadata':
      return (
        <>
          <MetadataInputStep
            csvText={args.importState.csvText}
            importResult={args.importState.result}
            variables={args.variables}
            onCsvTextChange={(csvText) =>
              args.setImportState((current) => ({ ...current, csvText }))
            }
            onImportCsv={args.importPastedCsv}
            onImportFile={args.importFile}
            onLoadDemo={args.loadDemo}
            onSaveManualVariable={args.saveManualVariable}
            onRemoveManualVariable={args.removeManualVariable}
          />
          <WarningList
            title={args.t('metadata.importError')}
            messages={
              args.keptWork
                ? [args.t('import.keptWork'), ...args.keptWork]
                : args.importError
                  ? [args.importError]
                  : []
            }
          />
        </>
      )
    case 'variables':
      return (
        <VariableReviewStep
          variables={args.variables}
          onCorrectVariable={args.correctVariable}
        />
      )
    case 'rules':
      return (
        <RuleReviewStep
          items={args.ruleReviews}
          methodologyPreset={args.project.methodologyPreset}
          onSelectMethodologyPreset={args.selectMethodologyPreset}
          onToggleRule={args.decideRule}
          onClearDecision={args.clearDecision}
          notInEffect={args.notInEffect}
          removedDecisions={args.removedDecisions}
        />
      )
    case 'plan':
      return (
        <CleaningPlanPreviewStep
          plan={args.cleaningPlan}
          validation={args.validation}
        />
      )
    case 'syntax':
      return (
        <SyntaxPreviewStep
          targetLanguages={args.project.targetLanguages}
          renderedScripts={args.renderedScripts}
          validation={args.validation}
          downloads={args.downloads}
        />
      )
    case 'export':
      return (
        <ExportStep
          downloads={args.downloads}
          validation={args.validation}
          targetLanguages={args.project.targetLanguages}
          renderedScripts={args.renderedScripts}
        />
      )
    default:
      return null
  }
}

function completedWorkflowSteps(
  variables: SurveyVariable[],
  cleaningPlan: unknown,
  hasValidPlan: boolean,
  downloadCount: number,
): WorkflowStepId[] {
  return [
    'project',
    ...(variables.length > 0
      ? (['metadata', 'variables', 'rules'] as const)
      : []),
    ...(cleaningPlan ? (['plan'] as const) : []),
    ...(hasValidPlan ? (['syntax'] as const) : []),
    ...(downloadCount > 0 ? (['export'] as const) : []),
  ]
}

function nextStep(step: WorkflowStepId): WorkflowStepId {
  const index = workflowSteps.findIndex((candidate) => candidate.id === step)
  return workflowSteps[Math.min(index + 1, workflowSteps.length - 1)].id
}

function previousStep(step: WorkflowStepId): WorkflowStepId {
  const index = workflowSteps.findIndex((candidate) => candidate.id === step)
  return workflowSteps[Math.max(index - 1, 0)].id
}

function readErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'The metadata file could not be imported.'
}

export default App
