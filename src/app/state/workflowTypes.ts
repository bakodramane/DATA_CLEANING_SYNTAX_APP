import type {
  BlockedRule,
  CleaningRule,
  MethodologyPresetId,
} from '../../rules'
import type { DictionaryImportResult } from '../../importers'
import type { RenderedScript } from '../../renderers'
import type {
  CleaningPlan,
  TargetLanguage,
  ValidationResult,
  SurveyVariable,
} from '../../core'

export const WORKFLOW_STEPS = [
  'project',
  'metadata',
  'variables',
  'rules',
  'plan',
  'syntax',
  'export',
] as const

export type WorkflowStepId = (typeof WORKFLOW_STEPS)[number]

export interface WorkflowStep {
  id: WorkflowStepId
  label: string
}

export interface ProjectMetadata {
  surveyName: string
  countryOrOrganisation: string
  surveyYear: string
  notes: string
  methodologyPreset: MethodologyPresetId
  targetLanguages: TargetLanguage[]
}

/** What a plan takes from the project rather than from the moment. */
export interface PlanIdentity {
  projectId: string
  createdAt: string
  revision: number
  contentFingerprint: string
}

export interface RuleReviewItem {
  variable: SurveyVariable
  recommendedRules: CleaningRule[]
  blockedRules: BlockedRule[]
  selectedRuleIds: string[]
}

export type SelectedRuleIdsByVariable = Record<string, string[]>

/** An analyst's decision on one rule. No entry means no decision. */
export type RuleDecision = 'selected' | 'deselected'

/** Decisions by internal variable ID, then by rule ID. */
export type RuleOverrides = Record<string, Record<string, RuleDecision>>

/** A variable with its internal ID, which never enters the plan. */
export interface ProjectVariable {
  id: string
  variable: SurveyVariable
  /** Type and role as imported, to count the analyst's corrections. */
  imported?: Pick<SurveyVariable, 'type' | 'role'>
}

export interface RemovedDecision {
  variableId: string
  variableName: string
  ruleId: string
  decision: RuleDecision
}

export interface DecisionState {
  variables: ProjectVariable[]
  overrides: RuleOverrides
  removed: RemovedDecision[]
  nextVariableNumber: number
}

export interface DecisionReviewItem extends RuleReviewItem {
  variableId: string
  decisions: Record<string, RuleDecision>
}

export type RenderedScriptsByLanguage = Partial<
  Record<TargetLanguage, RenderedScript>
>

export interface WorkflowOutputs {
  ruleReviews: RuleReviewItem[]
  cleaningPlan?: CleaningPlan
  validation?: ValidationResult
  renderedScripts: RenderedScriptsByLanguage
  downloads: DownloadArtifact[]
}

export interface DownloadArtifact {
  id: string
  label: string
  filename: string
  mimeType: string
  content: string
}

export interface ImportState {
  csvText: string
  result?: DictionaryImportResult
}
