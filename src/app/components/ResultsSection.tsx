// Importing a results file and showing its counts. Text from the file is shown
// as text only.
import { useRef } from 'react'
import type { CleaningPlan } from '../../core'
import { useI18n } from '../../i18n/useI18n'
import { translateRefusal, type Refusal } from '../state/project/messages'
import type { ResultCheck, ResultsDocument } from '../state/results/results'
import { stepTypeKey } from '../state/summaryReport'
import { ModalDialog } from './ModalDialog'

export interface ResultsView {
  results?: ResultsDocument
  /** Why the results do not fit the plan as it is now. */
  outOfDate?: Refusal
  /** What differs between the script and now without changing a check. */
  notes: string[]
  plan?: CleaningPlan
  busy: boolean
  refusal?: Refusal
  /** Results waiting for the analyst to agree to replace the stored ones. */
  incoming?: ResultsDocument
  imported: boolean
  onImport: (file: File) => void
  onReplace: () => void
  onKeep: () => void
}

export function ResultsSection({ view }: { view: ResultsView }) {
  const { language, t } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  const { results, outOfDate, incoming, refusal } = view

  return (
    <section className="results-section" aria-labelledby="results-heading">
      <h3 id="results-heading">{t('results.title')}</h3>
      <p>{t('results.help')}</p>
      <button
        className="secondary-button"
        type="button"
        onClick={() => input.current?.click()}
      >
        {t('results.import')}
      </button>
      <input
        ref={input}
        className="results-input"
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Cleared so that the same file can be chosen again.
          event.target.value = ''

          if (file) {
            view.onImport(file)
          }
        }}
      />
      <p role="status">
        {view.busy
          ? t('results.reading')
          : view.imported
            ? t('results.imported')
            : ''}
      </p>
      {refusal ? (
        <div className="warning-list" data-tone="error" role="alert">
          <p>{t('results.refused')}</p>
          <p>{translateRefusal(language, refusal)}</p>
        </div>
      ) : null}
      {results ? (
        <>
          {outOfDate ? (
            <div className="warning-list results-stale" data-tone="error">
              <p>
                <strong>{t('results.outOfDate')}</strong>
              </p>
              <p>{translateRefusal(language, outOfDate)}</p>
            </div>
          ) : (
            view.notes.map((note) => <p key={note}>{note}</p>)
          )}
          <p>
            {t('results.run', {
              time: runTime(language, results),
              rows: results.dataset.rows,
              columns: results.dataset.columns,
              r: results.versions.r,
              dplyr: results.versions.dplyr,
            })}
          </p>
          <p>
            <strong>{t('results.unweighted')}</strong>{' '}
            {t('results.confidential')}
          </p>
          <ResultsTable
            results={results}
            plan={outOfDate ? undefined : view.plan}
          />
        </>
      ) : null}
      {results && incoming ? (
        <ReplaceResultsDialog
          stored={results}
          incoming={incoming}
          onReplace={view.onReplace}
          onKeep={view.onKeep}
        />
      ) : null}
    </section>
  )
}

function runTime(language: string, { runAt }: ResultsDocument) {
  return new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(runAt))
}

const COLUMNS = [
  'eligible',
  'flagged',
  'notApplicable',
  'missingInformation',
] as const

function ResultsTable({
  results,
  plan,
}: {
  results: ResultsDocument
  /** Names the checks, when the results fit it. */
  plan?: CleaningPlan
}) {
  const { t } = useI18n()
  const steps = new Map(plan?.steps.map((step) => [step.id, step]))

  const label = (check: ResultCheck) => {
    const step = steps.get(check.stepId)
    const name =
      check.measure !== 'flag'
        ? t(`results.measure.${check.measure}`)
        : typeof step?.parameters.ruleName === 'string'
          ? step.parameters.ruleName
          : step
            ? t(stepTypeKey(step))
            : check.stepId

    return `${name}: ${check.variables.join(', ')}`
  }

  return (
    <div className="table-scroll" tabIndex={0}>
      <table className="results-table">
        <thead>
          <tr>
            <th>{t('results.check')}</th>
            <th>{t('results.status')}</th>
            {COLUMNS.map((column) => (
              <th key={column}>{t(`results.${column}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {results.checks.map((check, index) => {
            const state =
              check.status !== 'completed'
                ? check.status
                : check.flagged === 0
                  ? 'zero'
                  : 'flagged'

            return (
              <tr key={index} data-result={state}>
                <th scope="row">{label(check)}</th>
                <td>
                  <strong>{t(`results.status.${state}`)}</strong>
                  {check.reason ? (
                    <p className="small-note">
                      {check.status === 'unavailable'
                        ? t(`coverage.reason.${check.reason}`, {
                            variable: check.variables[0] ?? '',
                          })
                        : t(`results.reason.${check.reason}`)}
                    </p>
                  ) : null}
                </td>
                {COLUMNS.map((column) => (
                  <td key={column}>{check[column] ?? t('results.none')}</td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ReplaceResultsDialog({
  stored,
  incoming,
  onReplace,
  onKeep,
}: {
  stored: ResultsDocument
  incoming: ResultsDocument
  onReplace: () => void
  onKeep: () => void
}) {
  const { language, t } = useI18n()

  return (
    <ModalDialog
      title={t('results.replace.title')}
      onCancel={onKeep}
      actions={
        <>
          <button
            className="primary-button"
            type="button"
            onClick={onKeep}
            data-autofocus
          >
            {t('results.replace.keep')}
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={onReplace}
          >
            {t('results.replace.confirm')}
          </button>
        </>
      }
    >
      <table className="results-compare">
        <thead>
          <tr>
            <td />
            <th>{t('results.replace.stored')}</th>
            <th>{t('results.replace.new')}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{t('results.replace.runAt')}</th>
            <td>{runTime(language, stored)}</td>
            <td>{runTime(language, incoming)}</td>
          </tr>
          <tr>
            <th scope="row">{t('results.replace.rows')}</th>
            <td>{stored.dataset.rows}</td>
            <td>{incoming.dataset.rows}</td>
          </tr>
        </tbody>
      </table>
      {stored.dataset.rows !== incoming.dataset.rows ? (
        <p>{t('results.replace.rowsDiffer')}</p>
      ) : null}
      {stored.dataset.variableNamesHash !==
      incoming.dataset.variableNamesHash ? (
        <p>{t('results.replace.namesDiffer')}</p>
      ) : null}
    </ModalDialog>
  )
}
