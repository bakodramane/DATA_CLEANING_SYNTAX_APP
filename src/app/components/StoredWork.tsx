// What the browser keeps, what it can give back, and updating the app.
import { useId, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { contentFingerprint } from '../state/project/content'
import { MAX_AGE_DAYS, MAX_COPIES } from '../state/autosave/limits'
import { translateRefusal } from '../state/project/messages'
import { resultsMark } from '../state/results/results'
import type { AutosaveState, StoredCopy } from '../useAutosave'
import { ModalDialog } from './ModalDialog'

/** What is removed by itself, and what was on this load. */
function Limits({ removed }: { removed: number }) {
  const { t } = useI18n()

  return (
    <>
      <p className="small-note">
        {t(navigator.locks ? 'stored.limits' : 'stored.limitsAge', {
          copies: MAX_COPIES,
          days: MAX_AGE_DAYS,
        })}
      </p>
      {removed > 0 ? (
        <p>
          {t(`stored.removed.${removed === 1 ? 'one' : 'many'}`, {
            count: removed,
          })}
        </p>
      ) : null}
    </>
  )
}

export function AutosaveBar({
  status,
  textNotKept,
  removed,
  enabled,
  unkept,
  onSetEnabled,
  onDelete,
}: {
  status: AutosaveState
  textNotKept: boolean
  removed: number
  enabled: boolean
  /** The choice to turn autosave off could not be saved. */
  unkept: boolean
  onSetEnabled: (enabled: boolean) => void
  onDelete: () => void
}) {
  const { language, t } = useI18n()
  const [confirming, setConfirming] = useState(false)
  const text =
    status.state === 'kept'
      ? t('autosave.kept', {
          time: new Intl.DateTimeFormat(language, {
            timeStyle: 'short',
          }).format(new Date(status.at)),
        })
      : status.state === 'error'
        ? `${t(`autosave.${status.problem}`)}${
            status.reason ? ` ${translateRefusal(language, status.reason)}` : ''
          }`
        : t(`autosave.${status.state}`)

  return (
    <section className="autosave-bar" aria-label={t('autosave.title')}>
      <p
        className="autosave-status"
        data-state={status.state}
        role={
          status.state === 'error' || status.state.startsWith('delet')
            ? 'status'
            : undefined
        }
      >
        {text}
        {textNotKept && (status.state === 'idle' || status.state === 'kept')
          ? ` ${t('autosave.textNotKept')}`
          : ''}
        {unkept && status.state === 'off' ? ` ${t('autosave.unkept')}` : ''}
      </p>
      <div className="action-row">
        <button
          className="secondary-button"
          type="button"
          onClick={() => onSetEnabled(!enabled)}
        >
          {t(enabled ? 'autosave.turnOff' : 'autosave.turnOn')}
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => setConfirming(true)}
        >
          {t('stored.delete')}
        </button>
      </div>
      <p className="small-note">{t('stored.what')}</p>
      <Limits removed={removed} />
      {confirming ? (
        <ModalDialog
          title={t('stored.title')}
          onCancel={() => setConfirming(false)}
          actions={
            <>
              <button
                className="primary-button"
                type="button"
                onClick={() => setConfirming(false)}
                data-autofocus
              >
                {t('replace.cancel')}
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setConfirming(false)
                  onDelete()
                }}
              >
                {t('stored.confirm')}
              </button>
            </>
          }
        >
          <p>{t('stored.what')}</p>
          <Limits removed={0} />
          <p>{t('stored.removes')}</p>
          <p>{t('stored.stays')}</p>
        </ModalDialog>
      ) : null}
    </section>
  )
}

export function RecoveryDialog({
  copies,
  removed,
  deleting,
  failed,
  onRestore,
  onDownload,
  onDelete,
  onAfresh,
}: {
  copies: StoredCopy[]
  removed: number
  deleting: string[]
  failed: string[]
  onRestore: (copy: StoredCopy) => void
  onDownload: (copy: StoredCopy) => void
  onDelete: (copy: StoredCopy) => void
  onAfresh: () => void
}) {
  const { language, t } = useI18n()
  const [confirming, setConfirming] = useState<string>()
  const id = useId()
  const time = new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const first = copies.find(({ read }) => read.ok)

  return (
    <ModalDialog
      title={t('recovery.title')}
      onCancel={onAfresh}
      actions={
        <button
          className="secondary-button"
          type="button"
          onClick={onAfresh}
          data-autofocus={first ? undefined : true}
        >
          {t('recovery.afresh')}
        </button>
      }
    >
      <p>{t('recovery.help')}</p>
      <Limits removed={removed} />
      <ul className="recovery-list">
        {copies.map((copy, index) => {
          const { read } = copy
          const described = `${id}-${index}`

          return (
            <li
              className="recovery-copy"
              key={copy.key}
              data-damaged={read.ok ? undefined : true}
            >
              <div id={described}>
                {read.ok ? (
                  <>
                    <strong>{read.record.surveyName}</strong>
                    <p>
                      {t('projectFile.revision', {
                        revision: read.record.revision,
                      })}
                      {' · '}
                      {time.format(new Date(read.record.updatedAt))}
                      {' · '}
                      {t(
                        read.record.saved?.contentFingerprint ===
                          contentFingerprint(read.project) &&
                          read.record.saved?.results ===
                            resultsMark(read.project.results)
                          ? 'projectFile.noChanges'
                          : 'projectFile.unsaved',
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <strong>{t('recovery.damaged')}</strong>
                    {read.reasons.map((reason, number) => (
                      <p key={number}>{translateRefusal(language, reason)}</p>
                    ))}
                  </>
                )}
                {deleting.includes(copy.key) ? (
                  <p role="status">{t('recovery.deleting')}</p>
                ) : failed.includes(copy.key) ? (
                  <p role="alert">{t('recovery.deleteFailed')}</p>
                ) : null}
              </div>
              <div className="action-row">
                {read.ok &&
                !deleting.includes(copy.key) &&
                !failed.includes(copy.key) ? (
                  <button
                    className="primary-button"
                    type="button"
                    aria-describedby={described}
                    onClick={() => onRestore(copy)}
                    data-autofocus={copy === first ? true : undefined}
                  >
                    {t('recovery.restore')}
                  </button>
                ) : null}
                <button
                  className="secondary-button"
                  type="button"
                  aria-describedby={described}
                  onClick={() => onDownload(copy)}
                >
                  {t('recovery.download')}
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-describedby={described}
                  disabled={deleting.includes(copy.key)}
                  onClick={() => {
                    if (confirming === copy.key) {
                      onDelete(copy)
                    } else {
                      setConfirming(copy.key)
                    }
                  }}
                >
                  {t(
                    confirming === copy.key
                      ? 'recovery.confirmDelete'
                      : 'recovery.delete',
                  )}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </ModalDialog>
  )
}

export function UpdatePrompt({
  elsewhere,
  unsafe,
  onAccept,
  onSaveProject,
  onAnyway,
  onLater,
}: {
  /** Another tab already switched to the new version. */
  elsewhere: boolean
  /** Reloading now would lose work. */
  unsafe: boolean
  onAccept: () => void
  onSaveProject: () => void
  onAnyway: () => void
  onLater: () => void
}) {
  const { t } = useI18n()

  return (
    <section className="update-prompt" role="status">
      <p>{t(elsewhere ? 'update.elsewhere' : 'update.ready')}</p>
      {unsafe ? <p>{t('update.unsafe')}</p> : null}
      <div className="action-row">
        <button className="primary-button" type="button" onClick={onAccept}>
          {t(elsewhere ? 'update.reload' : 'update.now')}
        </button>
        {unsafe ? (
          <>
            <button
              className="secondary-button"
              type="button"
              onClick={onSaveProject}
            >
              {t('projectFile.saveFile')}
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={onAnyway}
            >
              {t('update.anyway')}
            </button>
          </>
        ) : null}
        <button className="secondary-button" type="button" onClick={onLater}>
          {t('update.later')}
        </button>
      </div>
    </section>
  )
}
