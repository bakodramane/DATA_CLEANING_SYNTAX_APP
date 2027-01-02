import { RECORD_UNITS, type RecordUnit } from '../../core'
import { useI18n } from '../../i18n/useI18n'
import type {
  ProjectVariable,
  RecordDefinition,
  RuleDecision,
} from '../state/workflowTypes'
import type { DuplicateCheckState } from '../../core'
import { HelpText } from './HelpText'

export interface RecordActions {
  setUnit: (unit: RecordUnit | undefined, unitName: string) => void
  setKeyVariable: (variableId: string, included: boolean) => void
  confirmKey: () => void
  setDuplicateDecision: (decision: RuleDecision | undefined) => void
}

interface RecordKeySectionProps extends RecordActions {
  record: RecordDefinition
  variables: ProjectVariable[]
  duplicateCheck: DuplicateCheckState
  /** Identifiers on which the analyst had turned the identifier rule off. */
  deselectedIdentifiers: string[]
}

/** What one record is, and which variables identify it. */
export function RecordKeySection({
  record,
  variables,
  duplicateCheck,
  deselectedIdentifiers,
  setUnit,
  setKeyVariable,
  confirmKey,
  setDuplicateDecision,
}: RecordKeySectionProps) {
  const { t } = useI18n()
  const key = record.key.flatMap(
    (id) => variables.find((entry) => entry.id === id) ?? [],
  )
  const others = variables.filter(({ id }) => !record.key.includes(id))
  const checked =
    duplicateCheck === 'included' ||
    (record.duplicates !== 'deselected' && duplicateCheck !== 'not_in_preset')
  const warnings = key.flatMap(({ variable }) => [
    ...(variable.role === 'weight' || variable.type === 'weight'
      ? [t('record.warning.weight', { variable: variable.name })]
      : []),
    ...(variable.declaredMissingCodes?.length
      ? [t('record.warning.missingCodes', { variable: variable.name })]
      : []),
  ])

  return (
    <section className="record-key" aria-labelledby="record-key-title">
      <h3 id="record-key-title">{t('record.title')}</h3>
      <HelpText>{t('record.help')}</HelpText>

      <div className="form-grid">
        <label>
          <span>{t('record.unit')}</span>
          <select
            value={record.unit ?? ''}
            onChange={(event) =>
              setUnit(
                (event.target.value || undefined) as RecordUnit | undefined,
                record.unitName,
              )
            }
          >
            <option value="">{t('record.unit.none')}</option>
            {RECORD_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {t(`record.unit.${unit}`)}
              </option>
            ))}
          </select>
        </label>
        {record.unit === 'other' ? (
          <label>
            <span>{t('record.unitName')}</span>
            <input
              type="text"
              maxLength={200}
              value={record.unitName}
              onChange={(event) => setUnit(record.unit, event.target.value)}
            />
          </label>
        ) : null}
        <label>
          <span>{t('record.addKey')}</span>
          <select
            value=""
            disabled={key.length >= 50}
            onChange={(event) => {
              if (event.target.value) {
                setKeyVariable(event.target.value, true)
              }
            }}
          >
            <option value="">{t('record.addKey.choose')}</option>
            {others.map(({ id, variable }) => (
              <option key={id} value={id}>
                {variable.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p id="record-key-list-title">{t('record.key')}</p>
      {key.length > 0 ? (
        <ul className="record-key-list" aria-labelledby="record-key-list-title">
          {key.map(({ id, variable }) => (
            <li key={id}>
              <code>{variable.name}</code>
              <button
                className="secondary-button"
                type="button"
                aria-label={t('record.removeKey', { variable: variable.name })}
                onClick={() => setKeyVariable(id, false)}
              >
                {t('common.remove')}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">{t('record.key.none')}</p>
      )}

      {record.lostKey.length > 0 ? (
        <div className="record-key-lost" role="alert">
          <p className="inline-warning">
            {t('record.lost', { variables: record.lostKey.join(', ') })}
          </p>
          <button
            className="secondary-button"
            type="button"
            onClick={confirmKey}
          >
            {t(key.length > 0 ? 'record.confirm' : 'record.confirmNone')}
          </button>
        </div>
      ) : null}

      {warnings.map((warning) => (
        <p className="inline-warning" key={warning}>
          {warning}
        </p>
      ))}

      {key.length > 0 ? (
        <div className="decision-state">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) =>
                setDuplicateDecision(
                  event.target.checked ? 'selected' : 'deselected',
                )
              }
            />
            <span>{t('record.checkDuplicates')}</span>
          </label>
          {record.duplicates ? (
            <button
              className="secondary-button"
              type="button"
              onClick={() => setDuplicateDecision(undefined)}
            >
              {t('decision.reset')}
            </button>
          ) : null}
        </div>
      ) : null}

      <p role="status" data-duplicate-check={duplicateCheck}>
        {t(`record.duplicates.${duplicateCheck}`)}
      </p>
      {deselectedIdentifiers.length > 0 ? (
        <p className="small-note">
          {t('record.deselectedIdentifiers', {
            variables: deselectedIdentifiers.join(', '),
          })}
        </p>
      ) : null}
    </section>
  )
}
