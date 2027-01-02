import type { TargetLanguage } from '../../core'
import { useI18n } from '../../i18n/useI18n'
import {
  CHECK_STATUSES,
  countChecks,
  type ScriptCoverage,
} from '../../renderers'
import { languageLabels } from '../state/appState'
import { checkReasonText, verificationText } from '../state/coverageText'

interface CoverageSummaryProps {
  target: TargetLanguage
  coverage: ScriptCoverage
}

export function CoverageSummary({ target, coverage }: CoverageSummaryProps) {
  const { language, t } = useI18n()
  const counts = countChecks(coverage.checks)
  const without = coverage.checks.filter((check) => check.reason)
  const title = t('coverage.title', { language: languageLabels[target] })

  return (
    <section className="coverage" aria-label={title}>
      <h3>{title}</h3>
      <p>{t('coverage.notRun')}</p>
      <p>{verificationText(language, target)}</p>
      <dl className="coverage-counts">
        <div>
          <dt>{t('coverage.total')}</dt>
          <dd>{counts.total}</dd>
        </div>
        {CHECK_STATUSES.map((status) => (
          <div key={status} data-status={status}>
            <dt>{t(`coverage.${status}`)}</dt>
            <dd>{counts[status]}</dd>
          </div>
        ))}
      </dl>
      {counts.total === 0 ? <p>{t('coverage.noChecks')}</p> : null}
      {coverage.duplicatesNotChecked ? (
        <p className="inline-warning">
          {t(`coverage.duplicates.${coverage.duplicatesNotChecked}`)}
        </p>
      ) : null}
      {coverage.unusableNames.length > 0 ? (
        <p className="blocked-export">
          {t('coverage.unusable', {
            names: coverage.unusableNames.join(', '),
          })}
        </p>
      ) : null}
      {without.length > 0 ? (
        <details>
          <summary>{t('coverage.reasons', { count: without.length })}</summary>
          <ul>
            {without.map((check, index) => (
              <li key={`${check.stepId}-${index}`}>
                <code>{check.stepId}</code> ({check.variables.join(', ')}),{' '}
                {t(`coverage.${check.status}`)}
                {t('punctuation.colon')} {checkReasonText(language, check)}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {coverage.otherSteps.length > 0 ? (
        <details>
          <summary>
            {t('coverage.otherSteps', { count: coverage.otherSteps.length })}
          </summary>
          <ul>
            {coverage.otherSteps.map((step) => (
              <li key={step.stepId}>
                <code>{step.stepId}</code>
                {t('punctuation.colon')} {t(`coverage.other.${step.status}`)}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  )
}
