import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { LanguageSelector } from './LanguageSelector'
import { OfflineStatusIndicator } from './OfflineStatusIndicator'
import { Stepper } from './Stepper'
import { BUILD_ID } from '../state/buildId'
import type { WorkflowStep, WorkflowStepId } from '../state/workflowTypes'

interface LayoutProps {
  activeStep: WorkflowStepId
  completedSteps: WorkflowStepId[]
  steps: WorkflowStep[]
  onSelectStep: (step: WorkflowStepId) => void
  /** Saving and opening, on every step. */
  projectArea: ReactNode
  children: ReactNode
}

export function Layout({
  activeStep,
  completedSteps,
  steps,
  onSelectStep,
  projectArea,
  children,
}: LayoutProps) {
  const { t } = useI18n()

  return (
    <main className="app-shell">
      <header className="topbar" aria-label={t('app.title')}>
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">
            DC
          </span>
          <div>
            <p className="eyebrow">{t('app.subtitle')}</p>
            <h1>{t('app.title')}</h1>
          </div>
        </div>
        <div className="topbar-actions">
          <LanguageSelector />
          <span className="status-pill">{t('app.offlineFirst')}</span>
        </div>
      </header>

      <Stepper
        activeStep={activeStep}
        completedSteps={completedSteps}
        steps={steps}
        onSelectStep={onSelectStep}
      />

      <OfflineStatusIndicator />

      {projectArea}

      <section className="step-panel">{children}</section>

      {BUILD_ID ? (
        <footer className="build-id">
          {t('app.build', { build: BUILD_ID })}
        </footer>
      ) : null}
    </main>
  )
}
