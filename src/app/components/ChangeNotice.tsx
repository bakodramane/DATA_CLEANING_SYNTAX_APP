import { useRef } from 'react'
import { translateBlockedRuleReason, translateRuleLabel } from '../../i18n'
import { useI18n } from '../../i18n/useI18n'
import {
  translateLostReason,
  translateReviewNote,
  type EditNotice,
} from '../state/changes'

interface ChangeNoticeProps {
  notice?: EditNotice
  onDismiss: () => void
}

/** The live region stays mounted, so that new content is announced. */
export function ChangeNotice({ notice, onDismiss }: ChangeNoticeProps) {
  const { language, t } = useI18n()
  const regionRef = useRef<HTMLDivElement>(null)

  return (
    <div
      className="change-notice-region"
      aria-live="polite"
      ref={regionRef}
      tabIndex={-1}
    >
      {notice ? (
        <section className="change-notice" aria-label={t('change.title')}>
          <h3>{t('change.title')}</h3>
          {notice.lost.length > 0 ? (
            <>
              <h4>{t('change.lost')}</h4>
              <ul>
                {notice.lost.map((entry) => (
                  <li key={`${entry.variableId}|${entry.rule.id}`}>
                    <code>{entry.variableName}</code>:{' '}
                    {translateRuleLabel(language, entry.rule)}.{' '}
                    {translateLostReason(language, entry.reason)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {notice.notInEffect.length > 0 ? (
            <>
              <h4>{t('change.notInEffect')}</h4>
              <ul>
                {notice.notInEffect.map((entry) => (
                  <li key={`${entry.variableId}|${entry.rule.id}`}>
                    <code>{entry.variableName}</code>:{' '}
                    {translateRuleLabel(language, entry.rule)} (
                    {t(`value.${entry.decision}`)}).{' '}
                    {translateBlockedRuleReason(language, entry.reason)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {notice.removed.length > 0 ? (
            <>
              <h4>{t('change.removed')}</h4>
              <ul>
                {notice.removed.map((entry) => (
                  <li key={`${entry.variableId}|${entry.rule.id}`}>
                    <code>{entry.variableName}</code>:{' '}
                    {translateRuleLabel(language, entry.rule)} (
                    {t(`value.${entry.decision}`)})
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {notice.notes.length > 0 ? (
            <>
              <h4>{t('change.notes')}</h4>
              <ul>
                {notice.notes.map((note) => (
                  <li key={`${note.stepId}|${note.problem.code}`}>
                    <code>{note.variableName}</code>:{' '}
                    {translateReviewNote(language, note)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {notice.gainedCount > 0 ? (
            <p>{t('change.gained', { count: notice.gainedCount })}</p>
          ) : null}
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              // The notice disappears: keep focus where it was.
              regionRef.current?.focus()
              onDismiss()
            }}
          >
            {t('change.dismiss')}
          </button>
        </section>
      ) : null}
    </div>
  )
}
