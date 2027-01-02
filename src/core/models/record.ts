/** What one record of the dataset is. */
export const RECORD_UNITS = ['household', 'person', 'plot', 'other'] as const

export type RecordUnit = (typeof RECORD_UNITS)[number]

/** Whether the plan checks for duplicate records and, if not, why. */
export const DUPLICATE_CHECK_STATES = [
  'included',
  'no_key',
  'key_incomplete',
  'deselected',
  'not_in_preset',
] as const

export type DuplicateCheckState = (typeof DUPLICATE_CHECK_STATES)[number]

/** Language-neutral. Plans made by earlier versions have none. */
export interface PlanRecord {
  unit?: RecordUnit
  /** The analyst's name for the unit "other". */
  unitName?: string
  /** Variable names. Absent when no complete key has been chosen. */
  key?: string[]
  duplicateCheck: DuplicateCheckState
}
