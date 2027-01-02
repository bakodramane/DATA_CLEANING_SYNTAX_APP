import { translateRuleLabel } from '../../i18n'
import { useI18n } from '../../i18n/useI18n'
import type { MethodologyPresetId, CleaningRule } from '../../rules'
import { translateLostReason, translateShortReason } from '../state/changes'
import type { SelectionComparison } from '../state/decisions'
import { ModalDialog } from './ModalDialog'

interface PresetPreviewDialogProps {
  preset: MethodologyPresetId
  comparison: SelectionComparison
  decisionCount: number
  onApply: () => void
  onDiscard: () => void
  onCancel: () => void
}

export function PresetPreviewDialog({
  preset,
  comparison,
  decisionCount,
  onApply,
  onDiscard,
  onCancel,
}: PresetPreviewDialogProps) {
  const { language, t } = useI18n()
  const line = (
    entry: { variableId: string; variableName: string; rule: CleaningRule },
    detail = '',
  ) => (
    <li key={`${entry.variableId}|${entry.rule.id}`}>
      <code>{entry.variableName}</code>:{' '}
      {translateRuleLabel(language, entry.rule)}
      {detail}
    </li>
  )
  const groups = [
    { key: 'gained', items: comparison.gained.map((entry) => line(entry)) },
    {
      key: 'lost',
      items: comparison.lost.map((entry) =>
        line(entry, `. ${translateLostReason(language, entry.reason)}`),
      ),
    },
    {
      key: 'kept',
      items: comparison.overridesKept.map((entry) =>
        line(entry, ` (${t(`value.${entry.decision}`)})`),
      ),
    },
    {
      key: 'notInEffect',
      items: comparison.overridesNotInEffect.map((entry) =>
        line(
          entry,
          ` (${t(`value.${entry.decision}`)}). ${translateShortReason(language, entry.reason)}`,
        ),
      ),
    },
  ]

  return (
    <ModalDialog
      title={t('preview.title', { preset: t(`preset.${preset}.name`) })}
      onCancel={onCancel}
      actions={
        <>
          <button
            className="primary-button"
            type="button"
            onClick={onApply}
            data-autofocus
          >
            {t('preview.apply')}
          </button>
          {decisionCount > 0 ? (
            <button
              className="secondary-button"
              type="button"
              onClick={onDiscard}
            >
              {t('preview.discard', { count: decisionCount })}
            </button>
          ) : null}
          <button className="secondary-button" type="button" onClick={onCancel}>
            {t('preview.cancel')}
          </button>
        </>
      }
    >
      <p>{t('preview.help')}</p>
      {groups.map(({ key, items }) =>
        items.length > 0 ? (
          <details key={key}>
            <summary>{t(`preview.${key}`, { count: items.length })}</summary>
            <ul>{items}</ul>
          </details>
        ) : (
          <p key={key}>{t(`preview.${key}`, { count: 0 })}</p>
        ),
      )}
    </ModalDialog>
  )
}
