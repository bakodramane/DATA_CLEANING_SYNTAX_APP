// Whether replacing the project would lose anything.
import { canonicalJson } from '../../../core'
import { createInitialProjectMetadata } from '../appState'
import { contentFingerprint, type ProjectContent } from './content'

/** `saved` is the fingerprint of the content last saved or opened from a file. */
export function hasWorkAtRisk(
  content: ProjectContent,
  saved: string | undefined,
): boolean {
  if (saved !== undefined) {
    return contentFingerprint(content) !== saved
  }

  const { variables, removed, consistencyRules, record } = content.decisions

  // A change of interface language alone is not work.
  return (
    variables.length > 0 ||
    removed.length > 0 ||
    consistencyRules.length > 0 ||
    record.unit !== undefined ||
    canonicalJson(content.project) !==
      canonicalJson(createInitialProjectMetadata())
  )
}
