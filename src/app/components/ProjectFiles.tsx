// Saving and opening a project. Text from a file is shown as text only.
import { useRef } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { translateHistory, type ReviewHistory } from '../state/project/history'
import {
  NOTICE_GROUPS,
  translateNotice,
  translateRefusal,
  type Notice,
  type Refusal,
} from '../state/project/messages'
import type { SaveOutcome } from '../useProjectSession'
import { ModalDialog } from './ModalDialog'

interface ProjectBarProps {
  revision: number
  savedRevision?: number
  atRisk: boolean
  /** A file is being read. */
  busy: boolean
  /** The name of the file last handed to the browser. */
  prepared?: string
  history: ReviewHistory
  onSave: () => void
  onOpen: (file: File) => void
  onNew: () => void
}

export function ProjectBar({
  revision,
  savedRevision,
  atRisk,
  busy,
  prepared,
  history,
  onSave,
  onOpen,
  onNew,
}: ProjectBarProps) {
  const { language, t } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  const state = atRisk
    ? 'unsaved'
    : savedRevision === undefined
      ? 'untouched'
      : 'noChanges'

  return (
    <section className="project-bar" aria-label={t('projectFile.title')}>
      <div className="action-row">
        <button className="secondary-button" type="button" onClick={onSave}>
          {t('projectFile.save')}
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => input.current?.click()}
        >
          {t('projectFile.open')}
        </button>
        <button className="secondary-button" type="button" onClick={onNew}>
          {t('projectFile.new')}
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Cleared so that the same file can be chosen again.
            event.target.value = ''

            if (file) {
              onOpen(file)
            }
          }}
        />
        <p>
          <span className="project-revision">
            {t('projectFile.revision', { revision })}
          </span>
          {' · '}
          {t(`projectFile.${state}`)}
          {savedRevision === undefined
            ? null
            : ` · ${t('projectFile.savedRevision', { revision: savedRevision })}`}
        </p>
      </div>
      <p className="small-note">{t('projectFile.help')}</p>
      <p role="status">
        {busy
          ? t('projectFile.reading')
          : prepared && !atRisk
            ? t('projectFile.prepared', { filename: prepared })
            : ''}
      </p>
      {history.entries.length > 0 ? (
        <details className="review-history">
          <summary>
            {t('projectFile.history', { count: history.entries.length })}
          </summary>
          <ol tabIndex={0}>
            {translateHistory(language, history).map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ol>
        </details>
      ) : null}
    </section>
  )
}

export function RefusalMessage({
  action,
  reasons,
  onDismiss,
}: {
  action: 'open' | 'save'
  reasons: Refusal[]
  onDismiss: () => void
}) {
  const { language, t } = useI18n()

  return (
    <section className="warning-list" data-tone="error" role="alert">
      <h3>{t(`projectFile.refused.${action}`)}</h3>
      <ul>
        {reasons.map((reason, index) => (
          <li key={index}>{translateRefusal(language, reason)}</li>
        ))}
      </ul>
      <button className="secondary-button" type="button" onClick={onDismiss}>
        {t('projectFile.dismissRefusal')}
      </button>
    </section>
  )
}

export function OpenNotices({
  notices,
  onDismiss,
}: {
  notices: Notice[]
  onDismiss: () => void
}) {
  const { language, t } = useI18n()

  if (notices.length === 0) {
    return null
  }

  return (
    <section
      className="warning-list open-notices"
      aria-label={t('projectFile.notices')}
    >
      <div className="open-notices-body" tabIndex={0}>
        {(['notRestored', 'versions', 'check'] as const).map((group) => {
          const own = notices.filter(
            ({ code }) => NOTICE_GROUPS[code] === group,
          )

          return own.length > 0 ? (
            <div key={group}>
              <h3>{t(`projectFile.group.${group}`)}</h3>
              <ul>
                {own.map((notice, index) => (
                  <li key={index}>{translateNotice(language, notice)}</li>
                ))}
              </ul>
            </div>
          ) : null
        })}
      </div>
      <button className="secondary-button" type="button" onClick={onDismiss}>
        {t('projectFile.dismissNotices')}
      </button>
    </section>
  )
}

export function ReplaceProjectDialog({
  outcome,
  onSave,
  onReplace,
  onCancel,
}: {
  /** Of saving from this dialog. */
  outcome?: SaveOutcome
  onSave: () => void
  onReplace: () => void
  onCancel: () => void
}) {
  const { language, t } = useI18n()

  return (
    <ModalDialog
      title={t('projectFile.replaceTitle')}
      onCancel={onCancel}
      actions={
        <>
          <button
            className="primary-button"
            type="button"
            onClick={onCancel}
            data-autofocus
          >
            {t('replace.cancel')}
          </button>
          <button className="secondary-button" type="button" onClick={onSave}>
            {t('projectFile.saveFirst')}
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={onReplace}
          >
            {t(
              outcome?.ok
                ? 'projectFile.replaceSaved'
                : 'projectFile.replaceConfirm',
            )}
          </button>
        </>
      }
    >
      <p>{t('projectFile.replaceHelp')}</p>
      <p role="status">
        {outcome?.ok
          ? `${t('projectFile.prepared', { filename: outcome.filename })} ${t('projectFile.checkSaved')}`
          : ''}
      </p>
      {outcome && !outcome.ok ? (
        <ul role="alert">
          {outcome.reasons.map((reason, index) => (
            <li key={index}>{translateRefusal(language, reason)}</li>
          ))}
        </ul>
      ) : null}
    </ModalDialog>
  )
}
