import type { CleaningStep, CleaningStepType } from './cleaning-step'
import type {
  Citation,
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
}

export interface CleaningPlan {
  id: string
  metadata: CleaningPlanMetadata
  variables: SurveyVariable[]
  steps: CleaningStep[]
  citations: Citation[]
  capabilityMatrix: RendererCapabilityMatrix<CleaningStepType>
  notes?: string[]
}
