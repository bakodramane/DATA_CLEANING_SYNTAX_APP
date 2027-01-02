import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import './App.css'
import type { Translator } from '../i18n'
import type { MethodologyPresetId } from '../rules'
import { useI18n } from '../i18n/useI18n'
import { ChangeNotice } from './components/ChangeNotice'
import {
  ComparisonRules,
  type ComparisonActions,
} from './components/ComparisonRules'
import {
  emptyComparisonDraft,
  isEmptyComparisonDraft,
} from './state/comparisonDraft'
import {
  RecordKeySection,
  type RecordActions,
} from './components/RecordKeySection'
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
import { renderRResultsScript } from '../renderers/r'
import type { RenderedScript } from '../renderers/types'
import type { SavedProject } from './state/project/projectFile'
import type { ResultsView } from './components/ResultsSection'
import {
  fitResults,
  readResultsFile,
  resultsTarget,
  scriptLanguage,
  type ReadResults,
  type ResultsDocument,
} from './state/results/results'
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
  slugify,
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
  confirmKey,
  correctVariableInState,
  countDecisions,
  createDecisionState,
  deriveRuleSelection,
  discardDecisions,
  importVariables,
  keyNames,
  plainVariables,
  removeConsistencyRule,
  removeVariableFromState,
  saveConsistencyRule,
  saveVariableInState,
  selectConsistencyRule,
  setDuplicateDecision,
  setKeyVariable,
  setRecordUnit,
  setRuleDecision,
} from './state/decisions'
import {
  duplicateCheckState,
  IDENTIFIER_RULE_ID,
  recordChecks,
  resolveRules,
  withRecordKey,
} from './state/recordChecks'
import type {
  ManualVariableFormValues,
  ManualVariableSaveResult,
} from './state/manualEntry'
import { derivePlan, createProjectId } from './state/project/content'
import type { Notice, Refusal } from './state/project/messages'
import { openProject, type OpenResult } from './state/project/projectFile'
import { MAX_FILE_BYTES } from './state/project/input'
import {
  OpenNotices,
  ProjectBar,
  RefusalMessage,
  ReplaceProjectDialog,
} from './components/ProjectFiles'
import {
  useProjectSession,
  type SaveOutcome,
  type SessionEvent,
} from './useProjectSession'
import {
  AutosaveBar,
  RecoveryDialog,
  UpdatePrompt,
} from './components/StoredWork'
import { downloadFile } from './download'
import { acceptUpdate, useUpdateState } from './pwa/updateState'
import {
  emptyDraft,
  isEmptyDraft,
  type ManualDraft,
} from './state/autosave/record'
import { hasWorkAtRisk } from './state/project/session'
import { useAutosave, type StoredCopy } from './useAutosave'
import type {
  DecisionState,
  ImportState,
  ProjectMetadata,
  RuleDecision,
  WorkflowStepId,
} from './state/workflowTypes'
import type { SurveyVariable } from '../core'
import type { DictionaryImportWarning } from '../importers'

type IncomingImport = Partial<Pick<ImportState, 'csvText'>> &
  Required<Pick<ImportState, 'result'>> & {
    /** A file name, or 'demo' or 'pasted'. */
    source: string
  }

type Opened = Extract<OpenResult, { ok: true }>

/** What waits for the analyst to agree to lose unsaved work. */
type Replacement = { kind: 'new' } | { kind: 'open'; opened: Opened }

function App() {
  const { language, setLanguage, t } = useI18n()
  const [activeStep, setActiveStep] = useState<WorkflowStepId>('project')
  const [project, setProject] = useState<ProjectMetadata>(
    createInitialProjectMetadata,
  )
  const [importState, setImportState] = useState<ImportState>({ csvText: '' })
  const [decisions, setDecisions] = useState(createDecisionState)
  const variables = useMemo(() => plainVariables(decisions), [decisions])
  const [importError, setImportError] = useState('')
  const session = useProjectSession({ language, project, decisions })
  const { identity, importWarnings } = session
  const context = useMemo(
    () => withRecordKey(buildRuleEngineContext(project), decisions),
    [decisions, project],
  )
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
            recordChecks(decisions),
          )
        : undefined,
    [context, decisions, identity, project, selection, variables],
  )
  const record = useMemo(
    () => ({
      definition: decisions.record,
      keyNames: keyNames(decisions),
      duplicateCheck: duplicateCheckState(
        recordChecks(decisions),
        project.methodologyPreset,
      ),
    }),
    [decisions, project.methodologyPreset],
  )
  const comparisonRules = useMemo(() => resolveRules(decisions), [decisions])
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
  // Offered whatever the chosen languages: it is not a cleaning script.
  const resultsScript = useMemo(
    () =>
      cleaningPlan && validation?.valid
        ? renderRResultsScript(cleaningPlan, { language, build: BUILD_ID })
        : undefined,
    [cleaningPlan, language, validation?.valid],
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
        {
          ...selection,
          context,
          removed: decisions.removed,
          record,
          rules: comparisonRules,
        },
        BUILD_ID,
        resultsScript,
      ),
    [
      cleaningPlan,
      comparisonRules,
      context,
      record,
      decisions.removed,
      language,
      project,
      renderedScripts,
      resultsScript,
      selection,
      validation,
      variables,
    ],
  )
  const resultsProblem = useMemo(
    () =>
      session.results
        ? fitResults(session.results, {
            projectId: identity.projectId,
            revision: identity.revision,
            content: { language, project, decisions },
            plan: cleaningPlan,
          })
        : undefined,
    [cleaningPlan, decisions, identity, language, project, session.results],
  )
  const resultsNotes: string[] = []

  if (session.results && !resultsProblem) {
    const made = scriptLanguage(session.results, {
      language,
      project,
      decisions,
    })!

    if (made !== language) {
      resultsNotes.push(
        t('results.otherLanguage', {
          language: t(`results.language.${made}`),
        }),
      )
    } else if (session.results.planRevision !== identity.revision) {
      resultsNotes.push(
        t('results.otherRevision', { saved: session.results.planRevision }),
      )
    }
  }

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
  const [busy, setBusy] = useState(false)
  const [resultsBusy, setResultsBusy] = useState(false)
  const [resultsImported, setResultsImported] = useState(false)
  const [resultsRefusal, setResultsRefusal] = useState<Refusal>()
  const [incomingResults, setIncomingResults] = useState<ResultsDocument>()
  const importing = useRef(0)
  const [refusal, setRefusal] = useState<{
    action: 'open' | 'save'
    reasons: Refusal[]
  }>()
  const [openNotices, setOpenNotices] = useState<Notice[]>([])
  const [replacement, setReplacement] = useState<Replacement>()
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome>()
  // Rises when the project is replaced, so that no step keeps old form state.
  const [projectNumber, setProjectNumber] = useState(0)
  const generation = useRef(0)
  const opening = useRef(0)
  const [manualDraft, setManualDraft] = useState(emptyDraft)
  // The pasted text as it was last imported.
  const [importedCsv, setImportedCsv] = useState('')
  const [ruleDraft, setRuleDraft] = useState(emptyComparisonDraft)
  const noDraft = isEmptyDraft(manualDraft) && isEmptyComparisonDraft(ruleDraft)
  const autosave = useAutosave({
    project: session.project,
    contentFingerprint: session.contentFingerprint,
    saved: session.saved,
    step: activeStep,
    csvText: importState.csvText,
    manual: manualDraft,
    comparison: isEmptyComparisonDraft(ruleDraft) ? undefined : ruleDraft,
    empty:
      !hasWorkAtRisk({ language, project, decisions }, undefined) && noDraft,
  })
  const notInFile =
    session.atRisk ||
    !noDraft ||
    (importState.csvText.trim() !== '' && importState.csvText !== importedCsv)
  // Leaving asks only when neither a file nor autosave holds the work.
  const unheld = useRef(false)
  useEffect(() => {
    unheld.current = (notInFile && !autosave.holds) || autosave.atRisk
  })
  useEffect(() => {
    const leaving = (event: BeforeUnloadEvent) => {
      if (unheld.current) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', leaving)

    return () => window.removeEventListener('beforeunload', leaving)
  }, [])
  const update = useUpdateState()
  const [updateLater, setUpdateLater] = useState<typeof update>('none')
  const [updateUnsafe, setUpdateUnsafe] = useState(false)
  const completedSteps = completedWorkflowSteps(
    variables,
    cleaningPlan,
    validation?.valid === true,
    downloads.length,
  )

  // A file import leaves the pasted text as it is now.
  const replaceVariables = (state: IncomingImport) => {
    const imported = state.result?.variables ?? []

    if (state.csvText !== undefined) {
      setImportedCsv(state.csvText)
    }

    setImportState((current) => ({
      csvText: state.csvText ?? current.csvText,
      result: state.result,
    }))
    session.setImportWarnings(state.result.warnings)
    session.record(
      { decisions: importVariables(latestDecisions.current, imported) },
      {
        code: 'metadata_imported',
        params: { source: state.source, count: imported.length },
      },
    )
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
        source: 'pasted',
        csvText: importState.csvText,
        result: importCsvDictionaryText(importState.csvText),
      })
    } catch (error) {
      setImportError(readErrorMessage(error))
    }
  }

  const loadDemo = () => {
    offerImport({
      source: 'demo',
      csvText: '',
      result: importDemoDictionary(),
    })
  }

  const importFile = async (file: File) => {
    const started = generation.current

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

      // The project it was meant for may have been replaced meanwhile.
      if (generation.current === started) {
        offerImport({ source: file.name, result })
      }
    } catch (error) {
      setKeptWork(undefined)
      setImportError(readErrorMessage(error))
    }
  }

  const changeVariables = (next: DecisionState, event: SessionEvent) => {
    session.record({ decisions: next }, event)
    setNotice(editNotice({ ...decisions, context }, { ...next, context }))
    setDecisions(next)
    setImportError('')
    setKeptWork(undefined)
  }

  const correctVariable = (
    variableName: string,
    patch: Partial<Pick<SurveyVariable, 'type' | 'role'>>,
  ) => {
    changeVariables(correctVariableInState(decisions, variableName, patch), {
      code: 'variable_corrected',
      params: { variable: variableName },
    })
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
      changeVariables(state, {
        code: editingName ? 'variable_edited' : 'variable_added',
        params: { variable: formValues.name.trim() },
      })
    }

    return result
  }

  const removeManualVariableFromWorkflow = (variableName: string) => {
    changeVariables(removeVariableFromState(decisions, variableName), {
      code: 'variable_removed',
      params: { variable: variableName },
    })
  }

  const applyPreset = (
    methodologyPreset: MethodologyPresetId,
    discard = false,
  ) => {
    const nextProject = { ...project, methodologyPreset }
    const nextDecisions = discard ? discardDecisions(decisions) : decisions

    session.record(
      { project: nextProject, decisions: nextDecisions },
      ...(discard && countDecisions(decisions) > 0
        ? [
            {
              code: 'decisions_discarded' as const,
              params: { count: countDecisions(decisions) },
            },
          ]
        : []),
      { code: 'preset_changed', params: { preset: methodologyPreset } },
    )
    setProject(nextProject)
    setDecisions(nextDecisions)
    setNotice(undefined)
    setPreviewPreset(undefined)
  }

  const decide = (
    variableId: string,
    ruleId: string,
    decision: RuleDecision | undefined,
  ) => {
    const next = setRuleDecision(decisions, variableId, ruleId, decision)
    const variable = decisions.variables.find(({ id }) => id === variableId)

    if (variable) {
      session.record(
        { decisions: next },
        {
          code: decision ? `rule_${decision}` : 'rule_decision_cleared',
          params: { ruleId, variable: variable.variable.name },
        },
      )
    }

    setDecisions(next)
  }

  // The key and the rules are content like any other decision.
  const changeRecord = (next: DecisionState, event: SessionEvent) => {
    session.record({ decisions: next }, event)
    setNotice(undefined)
    setDecisions(next)
  }

  const keyEvent = (
    next: DecisionState,
    code: 'record_key_changed' | 'record_key_confirmed',
  ): SessionEvent => ({
    code,
    params: { key: keyNames(next).join(', ') || '-' },
  })

  const recordActions: RecordActions = {
    setUnit: (unit, unitName) =>
      changeRecord(setRecordUnit(decisions, unit, unitName), {
        code: 'record_unit_changed',
      }),
    setKeyVariable: (variableId, included) => {
      const next = setKeyVariable(decisions, variableId, included)
      changeRecord(next, keyEvent(next, 'record_key_changed'))
    },
    confirmKey: () => {
      const next = confirmKey(decisions)
      changeRecord(next, keyEvent(next, 'record_key_confirmed'))
    },
    setDuplicateDecision: (decision) =>
      changeRecord(setDuplicateDecision(decisions, decision), {
        code: decision
          ? `duplicate_check_${decision}`
          : 'duplicate_check_cleared',
      }),
  }

  const ruleName = (ruleId: string) =>
    decisions.consistencyRules.find(({ id }) => id === ruleId)?.name ?? ruleId

  const comparisonActions: ComparisonActions = {
    setDraft: setRuleDraft,
    save: (values, editingId) => {
      const { state, problems } = saveConsistencyRule(
        decisions,
        values,
        editingId,
      )

      if (problems.length === 0) {
        changeRecord(state, {
          code: editingId
            ? 'consistency_rule_edited'
            : 'consistency_rule_added',
          params: { rule: values.name.trim() },
        })
      }

      return problems
    },
    remove: (ruleId) =>
      changeRecord(removeConsistencyRule(decisions, ruleId), {
        code: 'consistency_rule_removed',
        params: { rule: ruleName(ruleId) },
      }),
    select: (ruleId, selected) =>
      changeRecord(selectConsistencyRule(decisions, ruleId, selected), {
        code: selected
          ? 'consistency_rule_selected'
          : 'consistency_rule_deselected',
        params: { rule: ruleName(ruleId) },
      }),
  }

  const selectMethodologyPreset = (methodologyPreset: MethodologyPresetId) => {
    if (variables.length === 0) {
      applyPreset(methodologyPreset)
    } else {
      setPreviewPreset(methodologyPreset)
    }
  }

  const saveCurrent = () => {
    const outcome = session.save()

    setSaveOutcome(outcome)
    setRefusal(
      outcome.ok ? undefined : { action: 'save', reasons: outcome.reasons },
    )
  }

  const clearWorkflow = () => {
    generation.current += 1
    setProjectNumber(generation.current)
    setNotice(undefined)
    setKeptWork(undefined)
    setImportError('')
    setIncoming(undefined)
    setPreviewPreset(undefined)
    setReplacement(undefined)
    setRefusal(undefined)
    setSaveOutcome(undefined)
    importing.current += 1
    setResultsBusy(false)
    setResultsImported(false)
    setResultsRefusal(undefined)
    setIncomingResults(undefined)
    setImportState(({ csvText }) => ({ csvText }))
    setManualDraft(emptyDraft())
    setRuleDraft(emptyComparisonDraft())
    setHeadingRequest((count) => count + 1)
  }

  const restore = async (copy: StoredCopy) => {
    if (!copy.read.ok) {
      return
    }

    const { record, project: restored, notices } = copy.read
    await autosave.take(copy)
    clearWorkflow()
    session.load(restored, 'restore', record.saved)
    setProject(restored.project)
    setDecisions(restored.decisions)
    setLanguage(restored.language)
    setImportState({ csvText: record.csvText })
    setManualDraft(record.manual)
    setRuleDraft(record.comparison ?? emptyComparisonDraft())
    setOpenNotices([...notices, ...resultsNotices(restored)])
    setActiveStep(record.step)
  }

  const downloadCopy = ({ raw }: StoredCopy) => {
    const { file, surveyName } = (raw ?? {}) as {
      file?: unknown
      surveyName?: unknown
    }

    downloadFile(
      `${slugify(String(surveyName ?? 'stored-copy'))}.cleaning-project.json`,
      typeof file === 'string' ? file : JSON.stringify(raw, null, 2),
      'application/json',
    )
  }

  const updateNow = async () => {
    const held = await autosave.flush()

    if (notInFile && !held) {
      setUpdateUnsafe(true)
    } else {
      acceptUpdate()
    }
  }

  const replaceProject = (next: Replacement) => {
    clearWorkflow()
    // Autosave stopped by a deletion starts again with another project.
    void autosave.resume()

    if (next.kind === 'new') {
      const content = {
        language: session.current().language,
        project: createInitialProjectMetadata(),
        decisions: createDecisionState(),
      }

      session.reset(content)
      setProject(content.project)
      setDecisions(content.decisions)
      setOpenNotices([])
      setActiveStep('project')
      return
    }

    const { project: opened, source, notices } = next.opened

    session.load(opened, source)
    setProject(opened.project)
    setDecisions(opened.decisions)
    setLanguage(opened.language)
    setOpenNotices([...notices, ...resultsNotices(opened)])
    setActiveStep(
      opened.decisions.variables.length > 0 ? 'variables' : 'project',
    )
  }

  const offerReplacement = (next: Replacement) => {
    setSaveOutcome(undefined)

    if (session.currentlyAtRisk()) {
      setReplacement(next)
    } else {
      replaceProject(next)
    }
  }

  // Judged against the project as it is when the results are taken in.
  const takeResults = (next: ResultsDocument) => {
    const problem = fitResults(next, session.currentTarget())

    if (problem) {
      setResultsRefusal(problem)
    } else {
      session.takeResults(next)
      setResultsImported(true)
    }
  }

  const importResults = async (file: File) => {
    const number = ++importing.current
    let read: ReadResults

    setResultsBusy(true)
    setResultsImported(false)
    setResultsRefusal(undefined)
    setIncomingResults(undefined)

    try {
      const bytes = await file.slice(0, MAX_FILE_BYTES + 1).arrayBuffer()
      read = readResultsFile(new Uint8Array(bytes))
    } catch {
      read = { refusal: { code: 'unreadable' } }
    }

    // Another file, or another project, has been chosen meanwhile.
    if (number !== importing.current) {
      return
    }

    setResultsBusy(false)

    if ('refusal' in read) {
      setResultsRefusal(read.refusal)
      return
    }

    const problem = fitResults(read.document, session.currentTarget())

    if (problem) {
      setResultsRefusal(problem)
    } else if (session.currentResults()) {
      setIncomingResults(read.document)
    } else {
      takeResults(read.document)
    }
  }

  // The file is read and checked whole before anything else is touched.
  const openFile = async (file: File) => {
    const number = ++opening.current
    let result: OpenResult

    setBusy(true)

    try {
      // Let the message be painted before a large file holds the page.
      await new Promise((resolve) => setTimeout(resolve, 50))
      // One byte over the limit is enough to be refused for size.
      const bytes = await file.slice(0, MAX_FILE_BYTES + 1).arrayBuffer()
      result = openProject(new Uint8Array(bytes), {
        build: BUILD_ID,
        language: session.current().language,
        newProjectId: createProjectId(),
      })

      if (result.ok) {
        // A file that cannot be turned into a plan is not opened either.
        const { plan } = derivePlan(result.project, {
          ...result.project,
          contentFingerprint: '',
        })
        validatePlanForPreview(plan)
      }
    } catch {
      result = { ok: false, reasons: [{ code: 'unreadable' }] }
    }

    if (number !== opening.current) {
      return
    }

    setBusy(false)

    if (result.ok) {
      setRefusal(undefined)
      offerReplacement({ kind: 'open', opened: result })
    } else {
      setRefusal({ action: 'open', reasons: result.reasons })
    }
  }

  const continueWorkflow = () => {
    if (activeStep === 'metadata' && variables.length === 0) {
      setImportError(t('metadata.continueWithoutVariables'))
      return
    }

    setActiveStep(nextStep(activeStep))
  }

  const recordSection = (
    <RecordKeySection
      {...recordActions}
      record={decisions.record}
      variables={decisions.variables}
      duplicateCheck={record.duplicateCheck}
      deselectedIdentifiers={decisions.variables
        .filter(
          ({ id }) =>
            decisions.overrides[id]?.[IDENTIFIER_RULE_ID] === 'deselected',
        )
        .map(({ variable }) => variable.name)}
    />
  )
  const comparisonSection = (
    <ComparisonRules
      {...comparisonActions}
      draft={ruleDraft}
      rules={comparisonRules}
      variables={variables}
    />
  )
  const stepArgs: RenderStepArgs = {
    recordSection,
    comparisonSection,
    project,
    setProject,
    importState,
    setImportState,
    importPastedCsv,
    importFile,
    loadDemo,
    importError,
    keptWork,
    saveProject: saveCurrent,
    notInEffect: selection.overridesNotInEffect,
    removedDecisions: decisions.removed,
    clearDecision: (variableId, ruleId) =>
      decide(variableId, ruleId, undefined),
    importWarnings,
    manualDraft,
    setManualDraft,
    variables,
    correctVariable,
    saveManualVariable: saveManualVariableInWorkflow,
    removeManualVariable: removeManualVariableFromWorkflow,
    ruleReviews: selection.items,
    decideRule: (variableId, ruleId, selected) =>
      decide(variableId, ruleId, selected ? 'selected' : 'deselected'),
    selectMethodologyPreset,
    cleaningPlan,
    validation,
    renderedScripts,
    resultsScript,
    resultsView: {
      results: session.results,
      outOfDate: resultsProblem,
      notes: resultsNotes,
      plan: cleaningPlan,
      busy: resultsBusy,
      refusal: resultsRefusal,
      incoming: incomingResults,
      imported: resultsImported,
      onImport: (file) => void importResults(file),
      onReplace: () => {
        takeResults(incomingResults!)
        setIncomingResults(undefined)
      },
      onKeep: () => setIncomingResults(undefined),
    },
    downloads,
    t,
  }

  return (
    <Layout
      activeStep={activeStep}
      completedSteps={completedSteps}
      steps={workflowSteps}
      onSelectStep={setActiveStep}
      projectArea={
        <>
          {update !== 'none' && update !== updateLater ? (
            <UpdatePrompt
              elsewhere={update === 'elsewhere'}
              unsafe={updateUnsafe && notInFile && !autosave.holds}
              onAccept={() => void updateNow()}
              onSaveProject={saveCurrent}
              onAnyway={acceptUpdate}
              onLater={() => setUpdateLater(update)}
            />
          ) : null}
          <ProjectBar
            revision={identity.revision}
            savedRevision={session.savedRevision}
            atRisk={session.atRisk}
            busy={busy}
            prepared={saveOutcome?.ok ? saveOutcome.filename : undefined}
            history={session.history}
            onSave={saveCurrent}
            onOpen={openFile}
            onNew={() => offerReplacement({ kind: 'new' })}
          />
          <AutosaveBar
            status={autosave.status}
            textNotKept={autosave.textNotKept}
            removed={autosave.removed}
            enabled={autosave.enabled}
            unkept={autosave.unkept}
            onSetEnabled={autosave.setEnabled}
            onDelete={() => void autosave.deleteAll()}
          />
          {refusal ? (
            <RefusalMessage
              action={refusal.action}
              reasons={refusal.reasons}
              onDismiss={() => setRefusal(undefined)}
            />
          ) : null}
          <OpenNotices
            notices={openNotices}
            onDismiss={() => setOpenNotices([])}
          />
        </>
      }
    >
      <StepContent key={projectNumber} step={activeStep} args={stepArgs} />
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
          ruleCount={decisions.consistencyRules.length}
          onApply={() => applyPreset(previewPreset)}
          onDiscard={() => applyPreset(previewPreset, true)}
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
      {autosave.copies.length > 0 ? (
        <RecoveryDialog
          copies={autosave.copies}
          removed={autosave.removed}
          deleting={autosave.deleting}
          failed={autosave.failed}
          onRestore={(copy) => void restore(copy)}
          onDownload={downloadCopy}
          onDelete={(copy) => void autosave.remove(copy)}
          onAfresh={autosave.dismiss}
        />
      ) : null}
      {replacement ? (
        <ReplaceProjectDialog
          outcome={saveOutcome}
          onSave={saveCurrent}
          onReplace={() => replaceProject(replacement)}
          onCancel={() => setReplacement(undefined)}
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
  recordSection: ReactNode
  comparisonSection: ReactNode
  project: ProjectMetadata
  setProject: (project: ProjectMetadata) => void
  importState: ImportState
  setImportState: Dispatch<SetStateAction<ImportState>>
  importPastedCsv: () => void
  importFile: (file: File) => Promise<void>
  loadDemo: () => void
  importError: string
  importWarnings: DictionaryImportWarning[]
  manualDraft: ManualDraft
  setManualDraft: (draft: ManualDraft) => void
  keptWork?: string[]
  saveProject: () => void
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
  resultsScript?: RenderedScript
  resultsView: ResultsView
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
            importWarnings={args.importWarnings}
            manualDraft={args.manualDraft}
            onManualDraftChange={args.setManualDraft}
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
          record={args.recordSection}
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
          comparisonRules={args.comparisonSection}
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
          resultsScript={args.resultsScript}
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
          onSaveProject={args.saveProject}
          resultsView={args.resultsView}
        />
      )
    default:
      return null
  }
}

// Why stored results are not used, said when a project is opened or restored.
function resultsNotices(project: SavedProject): Notice[] {
  const problem =
    project.results &&
    fitResults(project.results, resultsTarget(project, project))

  return problem
    ? [
        {
          code: 'results_not_current',
          params: { ...problem.params, code: problem.code },
        },
      ]
    : []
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
