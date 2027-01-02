// A comparison rule as it is being written, kept across steps and restarts.
import type { RuleDraft } from './decisions'

export interface ComparisonDraft {
  values: RuleDraft
  editingId?: string
}

export function emptyComparisonDraft(): ComparisonDraft {
  return { values: { name: '', condition: '', reason: '' } }
}

export function isEmptyComparisonDraft({
  values,
  editingId,
}: ComparisonDraft): boolean {
  return (
    editingId === undefined && Object.values(values).every((value) => !value)
  )
}
