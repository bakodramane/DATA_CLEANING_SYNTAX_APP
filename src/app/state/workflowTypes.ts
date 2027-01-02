import type {
  BlockedRule,
  CleaningRule,
  MethodologyPresetId,
} from '../../rules'
import type { DictionaryImportResult } from '../../importers'
import type { RenderedScript } from '../../renderers'
import type {
  CleaningPlan,
  ConditionProblem,
  RecordUnit,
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
  checksFingerprint?: string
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

/** What the analyst says one record is, and what identifies it. */
export interface RecordDefinition {
  unit?: RecordUnit
  unitName: string
  /** Internal variable IDs, in the analyst's order. */
  key: string[]
  /**
   * Names of key variables that are gone. While any is listed, the key is not
   * complete and no duplicate check is made.
   */
  lostKey: string[]
  /** No entry: the preset decides. */
  duplicates?: RuleDecision
}

/** A comparison the analyst entered. It only ever flags. */
export interface ConsistencyRule {
  /** `r1`, `r2`, ...: never reused in a project. */
  id: string
  name: string
  /** A record is flagged when this is true. */
  condition: string
  reason: string
  selected: boolean
  /** The variables the condition named when it was saved. */
  refs: Array<{ id: string; name: string }>
}

export interface ResolvedRule {
  rule: ConsistencyRule
  /** Current names of the variables the rule reads and that still exist. */
  variables: string[]
  /** Why the rule cannot be applied. */
  problem?: ConditionProblem
}

/** What a plan takes from the record definition and the analyst's rules. */
export interface RecordChecks {
  unit?: RecordUnit
  unitName: string
  keyNames: string[]
  keyIncomplete: boolean
  duplicates?: RuleDecision
  /** Selected rules only. */
  rules: ResolvedRule[]
}

export interface DecisionState {
  record: RecordDefinition
  consistencyRules: ConsistencyRule[]
  nextRuleNumber: number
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
