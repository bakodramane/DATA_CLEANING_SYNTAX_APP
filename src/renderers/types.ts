import type { CleaningStepType, StepRequiringAdaptation } from '../core'
import type { LanguageCode } from '../i18n/types'
import type { ScriptCoverage } from './coverage'

export type RenderedLanguage = 'r' | 'spss18' | 'stata14' | 'python'

export interface UnsupportedRenderedStep {
  id: string
  type: CleaningStepType
  reason: string
}

export interface RenderedScript {
  language: RenderedLanguage
  filename: string
  content: string
  warnings: string[]
  unsupportedSteps: UnsupportedRenderedStep[]
  /** Checks left out because their condition cannot be executed. */
  requiresAdaptation: StepRequiringAdaptation[]
  coverage: ScriptCoverage
}

export interface RenderOptions {
  dataFrameName?: string
  filename?: string
  generatedAt?: Date | string
  language?: LanguageCode
  /** Names the app build in the header. Left out when not given. */
  build?: string
}
