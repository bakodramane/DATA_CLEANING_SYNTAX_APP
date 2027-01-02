import { useI18n } from '../../i18n/useI18n'
import { downloadFile } from '../download'
import { languageLabels } from '../state/appState'
import type { DownloadArtifact } from '../state/workflowTypes'

interface DownloadButtonProps {
  artifact: DownloadArtifact
  disabled?: boolean
}

export function DownloadButton({
  artifact,
  disabled = false,
}: DownloadButtonProps) {
  const { t } = useI18n()
  const handleDownload = () =>
    downloadFile(artifact.filename, artifact.content, artifact.mimeType)

  return (
    <button
      className="secondary-button"
      type="button"
      onClick={handleDownload}
      disabled={disabled}
    >
      {t('common.download')} {translatedDownloadLabel(artifact, t)}
    </button>
  )
}

function translatedDownloadLabel(
  artifact: DownloadArtifact,
  t: ReturnType<typeof useI18n>['t'],
): string {
  if (artifact.id === 'cleaning-plan-json') {
    return t('download.cleaningPlanJson')
  }

  if (artifact.id === 'summary-report') {
    return t('download.summaryReport')
  }

  const labelKeyById: Record<string, string> = {
    'spss18-script': 'download.spssSyntax',
    'stata14-script': 'download.stataDoFile',
    'r-script': 'download.rScript',
    'r-results-script': 'resultsScript.title',
    'python-script': 'download.pythonScript',
  }
  const labelKey = labelKeyById[artifact.id]

  if (labelKey) {
    return t(labelKey)
  }

  const language = artifact.id.replace(/-script$/, '')
  const label = languageLabels[language as keyof typeof languageLabels]

  return label ? t('download.script', { language: label }) : artifact.label
}
