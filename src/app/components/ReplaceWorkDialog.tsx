import { useI18n } from '../../i18n/useI18n'
import type { WorkAtRisk } from '../state/changes'
import { ModalDialog } from './ModalDialog'

interface ReplaceWorkDialogProps {
  risk: WorkAtRisk
  onConfirm: () => void
  onCancel: () => void
}

export function ReplaceWorkDialog({
  risk,
  onConfirm,
  onCancel,
}: ReplaceWorkDialogProps) {
  const { t } = useI18n()
  const lines = [
    ['recordKey', risk.recordKey],
    ['comparisonRules', risk.comparisonRules],
    ['decisions', risk.decisions],
    ['manual', risk.manualVariables],
    ['corrections', risk.corrections],
  ] as const

  return (
    <ModalDialog
      title={t('replace.title')}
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
          <button
            className="secondary-button"
            type="button"
            onClick={onConfirm}
          >
            {t('replace.confirm')}
          </button>
        </>
      }
    >
      <p>{t('replace.help')}</p>
      <ul>
        {lines
          .filter(([, count]) => count > 0)
          .map(([key, count]) => (
            <li key={key}>{t(`replace.${key}`, { count })}</li>
          ))}
      </ul>
    </ModalDialog>
  )
}
