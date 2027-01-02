// What the analyst did that matters, for review later. Codes and parameters
// only: no user name, device or free description.
import {
  translate,
  translateWithFallback,
  type LanguageCode,
} from '../../../i18n'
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
  'results_imported',
  'record_unit_changed',
  'record_key_changed',
  'record_key_confirmed',
  'duplicate_check_selected',
  'duplicate_check_deselected',
  'duplicate_check_cleared',
  'consistency_rule_added',
  'consistency_rule_edited',
  'consistency_rule_removed',
  'consistency_rule_selected',
  'consistency_rule_deselected',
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

type NewEntry = HistoryEntry & { code: (typeof HISTORY_CODES)[number] }

/** As appendHistory, but a run of the same event keeps only its last entry. */
export function recordHistory(
  history: ReviewHistory,
  entry: NewEntry,
): ReviewHistory {
  const last = history.entries.at(-1)
  // One move between presets is the same event, whichever presets it passed.
  const same =
    last?.code === entry.code &&
    (entry.code === 'preset_changed' ||
      entry.code === 'record_unit_changed' ||
      JSON.stringify(last.params) === JSON.stringify(entry.params))

  return appendHistory(
    same ? { ...history, entries: history.entries.slice(0, -1) } : history,
    entry,
  )
}

// Stored values are codes; these are shown as words.
function displayParams(language: LanguageCode, params?: MessageParams) {
  if (!params) {
    return params
  }

  const { preset, source } = params

  return {
    ...params,
    ...(preset === undefined
      ? {}
      : {
          preset: translateWithFallback(
            language,
            `preset.${preset}.name`,
            String(preset),
          ),
        }),
    ...(source === 'demo' || source === 'pasted'
      ? { source: translate(language, `history.source.${source}`) }
      : {}),
  }
}

export function translateHistory(
  language: LanguageCode,
  history: ReviewHistory,
): string[] {
  const time = new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return [
    ...(history.dropped > 0
      ? [translate(language, 'history.dropped', { count: history.dropped })]
      : []),
    ...history.entries.map(
      ({ at, revision, code, params }) =>
        `${time.format(new Date(at))} (${translate(language, 'history.revision', { revision })}) ${translate(language, `history.${code}`, displayParams(language, params))}`,
    ),
  ]
}
