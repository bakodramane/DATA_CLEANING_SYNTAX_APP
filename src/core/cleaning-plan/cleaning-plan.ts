import type { CleaningStep, CleaningStepType } from './cleaning-step'
import type {
  Citation,
  PlanRecord,
  RendererCapabilityMatrix,
  SurveyVariable,
} from '../models'

export interface CleaningPlanMetadata {
  title: string
  description?: string
  createdAt: string
  updatedAt?: string
  version: string
  assumptions: string[]
  /** The app build that exported the plan. Plans up to 0.9.0 have none. */
  appBuild?: string
  /** The revision of the project the plan was made from. */
  projectRevision?: number
  /** Differs when the project content differs, also under one revision. */
  contentFingerprint?: string
  /** The same without the interface language, which changes no check. */
  checksFingerprint?: string
}

export interface CleaningPlan {
  id: string
  metadata: CleaningPlanMetadata
  variables: SurveyVariable[]
  /** The record unit and identifier key. Older plans have none. */
  record?: PlanRecord
  steps: CleaningStep[]
  citations: Citation[]
  capabilityMatrix: RendererCapabilityMatrix<CleaningStepType>
  notes?: string[]
}
