import { useMemo, useState } from 'react'
import type { TargetLanguage, ValidationResult } from '../../core'
import type { RenderedScript } from '../../renderers/types'
import { useI18n } from '../../i18n/useI18n'
import { languageLabels, scriptExtensions } from '../state/appState'
import type {
  DownloadArtifact,
  RenderedScriptsByLanguage,
} from '../state/workflowTypes'
import { CodePreview } from './CodePreview'
import { CoverageSummary } from './CoverageSummary'
import { DownloadButton } from './DownloadButton'
import { HelpText } from './HelpText'
import { WarningList } from './WarningList'

interface SyntaxPreviewStepProps {
  targetLanguages: TargetLanguage[]
  renderedScripts: RenderedScriptsByLanguage
  resultsScript?: RenderedScript
  validation?: ValidationResult
  downloads: DownloadArtifact[]
}

export function SyntaxPreviewStep({
  targetLanguages,
  renderedScripts,
  resultsScript,
  validation,
  downloads,
}: SyntaxPreviewStepProps) {
  const { t } = useI18n()
  const [activeTab, setActiveTab] = useState<TargetLanguage | 'results'>(
    targetLanguages[0] ?? 'r',
  )
  const activeLanguage = activeTab === 'results' ? 'r' : activeTab
  const availableLanguages: TargetLanguage[] =
    targetLanguages.length > 0 ? targetLanguages : ['r']
  const showResults = activeTab === 'results' && resultsScript !== undefined
  const activeScript = showResults
    ? resultsScript
    : (renderedScripts[activeLanguage] ??
      renderedScripts[availableLanguages[0]])
  const scriptDownload = useMemo(
    () =>
      downloads.find(
        (artifact) =>
          artifact.id ===
          (showResults
            ? 'r-results-script'
            : `${activeScript?.language ?? activeLanguage}-script`),
      ),
    [activeLanguage, activeScript?.language, downloads, showResults],
  )

  if (!validation) {
    return (
      <div className="step-content">
        <div className="step-heading">
          <p className="eyebrow">{t('workflow.step', { number: 6 })}</p>
          <h2>{t('syntax.title')}</h2>
          <HelpText>{t('syntax.help')}</HelpText>
        </div>
        <p className="empty-state">{t('syntax.empty')}</p>
      </div>
    )
  }

  if (!validation.valid) {
    return (
      <div className="step-content">
        <div className="step-heading">
          <p className="eyebrow">{t('workflow.step', { number: 6 })}</p>
          <h2>{t('syntax.title')}</h2>
          <HelpText>{t('syntax.help')}</HelpText>
        </div>
        <p className="empty-state">{t('syntax.invalid')}</p>
        <p className="blocked-export">{t('coverage.noScript')}</p>
      </div>
    )
  }

  return (
    <div className="step-content">
      <div className="step-heading">
        <p className="eyebrow">{t('workflow.step', { number: 6 })}</p>
        <h2>{t('syntax.title')}</h2>
        <HelpText>{t('syntax.help')}</HelpText>
      </div>

      <div
        className="tab-row"
        role="tablist"
        aria-label={t('syntax.languages')}
      >
        {availableLanguages.map((language) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === language}
            className="tab-button"
            data-active={activeTab === language}
            key={language}
            onClick={() => setActiveTab(language)}
          >
            {languageLabels[language]}
          </button>
        ))}
        {resultsScript ? (
          <button
            type="button"
            role="tab"
            aria-selected={showResults}
            className="tab-button"
            data-active={showResults}
            onClick={() => setActiveTab('results')}
          >
            {t('resultsScript.title')}
          </button>
        ) : null}
      </div>

      {activeScript ? (
        <>
          {showResults ? (
            <p className="results-note">{t('resultsScript.help')}</p>
          ) : null}
          <section className="script-meta">
            <span>
              {t('common.filename')}: {activeScript.filename}
            </span>
            <span>
              {t('common.extension')}: .{scriptExtensions[activeLanguage]}
            </span>
          </section>
          <CoverageSummary
            target={activeScript.language}
            coverage={activeScript.coverage}
          />
          <WarningList
            title={t('syntax.rendererWarnings')}
            emptyMessage={t('syntax.noRendererWarnings')}
            messages={[
              ...activeScript.warnings,
              ...activeScript.unsupportedSteps.map(
                (step) => `${step.id}: ${step.reason}`,
              ),
            ]}
          />
          <CodePreview
            label={t('syntax.generatedScript', {
              language: showResults
                ? t('resultsScript.title')
                : languageLabels[activeLanguage],
            })}
            content={activeScript.content}
          />
          {scriptDownload ? <DownloadButton artifact={scriptDownload} /> : null}
        </>
      ) : (
        <p className="empty-state">{t('syntax.empty')}</p>
      )}
    </div>
  )
}
