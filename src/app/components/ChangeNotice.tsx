import { useLayoutEffect, useRef, useState } from 'react'
import { translateRuleLabel } from '../../i18n'
import { useI18n } from '../../i18n/useI18n'
import {
  translateLostReason,
  translateReviewNote,
  translateShortReason,
  type EditNotice,
} from '../state/changes'

interface ChangeNoticeProps {
  notice?: EditNotice
  onDismiss: () => void
}

/** The live region stays mounted, so that new content is announced. */
export function ChangeNotice({ notice, onDismiss }: ChangeNoticeProps) {
  const { language, t } = useI18n()
  const [expandedNotice, setExpandedNotice] = useState<EditNotice>()
  const expanded = notice !== undefined && expandedNotice === notice
  const regionRef = useRef<HTMLDivElement>(null)
  const edited = useRef<{ notice: EditNotice; element: Element | null }>(null)

  // The notice sits over the page, so the control just edited is scrolled
  // clear of it, and later focus moves stop above it.
  useLayoutEffect(() => {
    const region = regionRef.current

    if (!notice || !region) {
      return
    }

    if (edited.current?.notice !== notice) {
      edited.current = { notice, element: document.activeElement }
    }

    const { element } = edited.current
    const root = document.documentElement
    root.style.scrollPaddingBottom = `${region.offsetHeight + 16}px`

    if (element?.isConnected && element !== document.body) {
      const control = element.getBoundingClientRect()
      const cover = region.getBoundingClientRect()
      const overlap = control.bottom + 8 - cover.top

      if (overlap > 0 && control.top < cover.bottom) {
        window.scrollBy(0, overlap)
      }
    }

    return () => {
      root.style.scrollPaddingBottom = ''
    }
  }, [notice, expanded])

  const counts = notice
    ? (
        [
          ['lost', notice.lost.length],
          ['notInEffect', notice.notInEffect.length],
          ['removed', notice.removed.length],
          ['notes', notice.notes.length],
          ['lostKey', notice.lostKey.length],
          ['rules', notice.rules.length],
          ['gained', notice.gainedCount],
        ] as const
      )
        .filter(([, count]) => count > 0)
        .map(([key, count]) =>
          t(`change.count.${key}.${count === 1 ? 'one' : 'many'}`, { count }),
        )
        .join(', ')
    : ''
  const hasDetails =
    notice !== undefined &&
    notice.lost.length +
      notice.notInEffect.length +
      notice.removed.length +
      notice.notes.length +
      notice.lostKey.length +
      notice.rules.length >
      0

  return (
    <div
      className="change-notice-region"
      aria-live="polite"
      ref={regionRef}
      tabIndex={-1}
    >
      {notice ? (
        <section className="change-notice" aria-label={t('change.title')}>
          <div className="change-notice-bar">
            <p>{t('change.summary', { counts })}</p>
            {hasDetails ? (
              <button
                className="secondary-button"
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpandedNotice(expanded ? undefined : notice)}
              >
                {t(expanded ? 'change.hide' : 'change.show')}
              </button>
            ) : null}
            <button
              className="secondary-button"
              type="button"
              aria-label={t('change.dismiss')}
              onClick={() => {
                // The notice disappears: keep focus where it was.
                regionRef.current?.focus({ preventScroll: true })
                onDismiss()
              }}
            >
              {t('change.dismissShort')}
            </button>
          </div>
          {expanded ? (
            <div className="change-notice-details" tabIndex={0}>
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
                        {translateShortReason(language, entry.reason)}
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
              {notice.lostKey.length > 0 ? (
                <>
                  <h4>{t('change.lostKey')}</h4>
                  <p>
                    {t('change.lostKeyHelp', {
                      variables: notice.lostKey.join(', '),
                    })}
                  </p>
                </>
              ) : null}
              {notice.rules.length > 0 ? (
                <>
                  <h4>{t('change.rules')}</h4>
                  <ul>
                    {notice.rules.map(({ rule, problem }) => (
                      <li key={rule.id}>
                        {rule.name}
                        {t('punctuation.colon')}{' '}
                        {t(`ruleForm.problem.${problem!.code}`, {
                          variable: problem!.variable ?? '',
                        })}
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
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
