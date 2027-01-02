// What the analyst did that matters, for review later. Codes and parameters
// only: no user name, device or free description.
import { translate, type LanguageCode } from '../../../i18n'
import type { MessageParams } from './messages'

export const HISTORY_LIMIT = 500

export const HISTORY_CODES = [
  'metadata_imported',
  'variable_corrected',
  'variable_added',
  'variable_edited',
  'variable_removed',
  'rule_selected',
  'rule_deselected',
  'rule_decision_cleared',
  'decisions_discarded',
  'preset_changed',
  'project_opened',
  'project_saved',
  'plan_converted',
] as const

export interface HistoryEntry {
  at: string
  revision: number
  code: string
  params?: MessageParams
}

export interface ReviewHistory {
  entries: HistoryEntry[]
  /** How many older entries were dropped to keep the list bounded. */
  dropped: number
}

export function emptyHistory(): ReviewHistory {
  return { entries: [], dropped: 0 }
}

export function appendHistory(
  history: ReviewHistory,
  entry: HistoryEntry & { code: (typeof HISTORY_CODES)[number] },
): ReviewHistory {
  const entries = [...history.entries, entry]
  const excess = Math.max(0, entries.length - HISTORY_LIMIT)

  return {
    entries: entries.slice(excess),
    dropped: history.dropped + excess,
  }
}

export function translateHistory(
  language: LanguageCode,
  history: ReviewHistory,
): string[] {
  return [
    ...(history.dropped > 0
      ? [translate(language, 'history.dropped', { count: history.dropped })]
      : []),
    ...history.entries.map(
      ({ at, revision, code, params }) =>
        `${at} (${translate(language, 'history.revision', { revision })}) ${translate(language, `history.${code}`, params)}`,
    ),
  ]
}
