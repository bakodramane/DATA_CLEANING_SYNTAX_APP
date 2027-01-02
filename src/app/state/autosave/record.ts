// A copy of the work kept in the browser: the project file, and what is needed
// to resume. Read back as untrusted input.
import { importCsvDictionaryText } from '../appState'
import type { ComparisonDraft } from '../comparisonDraft'
import {
  emptyManualVariableForm,
  type ManualVariableFormValues,
} from '../manualEntry'
import { isRealDate } from '../project/input'
import { MAX_AGE_DAYS, MAX_COPIES } from './limits'
import type { Notice, Refusal } from '../project/messages'
import {
  openProject,
  type OpenOptions,
  type SavedProject,
} from '../project/projectFile'
import { WORKFLOW_STEPS, type WorkflowStepId } from '../workflowTypes'

export interface ManualDraft {
  values: ManualVariableFormValues
  editingName?: string
}

export function emptyDraft(): ManualDraft {
  return { values: { ...emptyManualVariableForm } }
}

export function isEmptyDraft({ values, editingName }: ManualDraft): boolean {
  return (
    editingName === undefined &&
    (
      Object.keys(emptyManualVariableForm) as (keyof ManualVariableFormValues)[]
    ).every((field) => values[field] === emptyManualVariableForm[field])
  )
}

export interface SavedMark {
  revision: number
  contentFingerprint: string
  /** The results saved with it, if any. */
  results?: string
}

export interface Autosave {
  version: 1
  key: string
  updatedAt: string
  surveyName: string
  revision: number
  /** The content last saved to, or opened from, a file. */
  saved?: SavedMark
  step: WorkflowStepId
  csvText: string
  manual: ManualDraft
  /** A half-written comparison rule. */
  comparison?: ComparisonDraft
  /** The content of a project file. */
  file: string
}

export function createAutosave(fields: Omit<Autosave, 'version'>): Autosave {
  return { version: 1, ...fields }
}

export type ReadAutosave =
  | {
      ok: true
      record: Autosave
      project: SavedProject
      notices: Notice[]
    }
  | { ok: false; reasons: Refusal[] }

export function readAutosave(raw: unknown, options: OpenOptions): ReadAutosave {
  if (!isAutosave(raw)) {
    return unreadable()
  }

  const opened = openProject(raw.file, options)

  if (!opened.ok) {
    return opened
  }

  return opened.source === 'project'
    ? {
        ok: true,
        record: raw,
        project: opened.project,
        notices: opened.notices,
      }
    : unreadable()
}

function unreadable(): ReadAutosave {
  return { ok: false, reasons: [{ code: 'unreadable' }] }
}

function isAutosave(raw: unknown): raw is Autosave {
  if (!isObject(raw) || !isObject(raw.manual)) {
    return false
  }

  const { values, editingName } = raw.manual

  return (
    raw.version === 1 &&
    typeof raw.key === 'string' &&
    typeof raw.updatedAt === 'string' &&
    isRealDate(raw.updatedAt) &&
    typeof raw.surveyName === 'string' &&
    isCount(raw.revision) &&
    (raw.saved === undefined ||
      (isObject(raw.saved) &&
        isCount(raw.saved.revision) &&
        typeof raw.saved.contentFingerprint === 'string' &&
        (raw.saved.results === undefined ||
          typeof raw.saved.results === 'string'))) &&
    WORKFLOW_STEPS.includes(raw.step as WorkflowStepId) &&
    (raw.comparison === undefined || isComparisonDraft(raw.comparison)) &&
    typeof raw.csvText === 'string' &&
    typeof raw.file === 'string' &&
    (editingName === undefined || typeof editingName === 'string') &&
    isObject(values) &&
    Object.keys(emptyManualVariableForm).every(
      (field) => typeof values[field] === 'string',
    )
  )
}

function isComparisonDraft(raw: unknown): boolean {
  if (!isObject(raw) || !isObject(raw.values)) {
    return false
  }

  const { name, condition, reason } = raw.values

  return (
    [name, condition, reason].every((value) => typeof value === 'string') &&
    (raw.editingId === undefined || typeof raw.editingId === 'string')
  )
}

const isCount = (value: unknown) => Number.isInteger(value) && Number(value) > 0

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Copies of closed tabs that are too old, or beyond the newest few. Without
 * knowing which tabs are open, by age only: an open tab's copy could be counted.
 */
export function prunableKeys(
  records: unknown[],
  openKeys: ReadonlySet<string> | undefined,
  now: number,
): string[] {
  return (
    records
      .filter(
        (record): record is { key: string; updatedAt: string } =>
          isObject(record) &&
          typeof record.key === 'string' &&
          typeof record.updatedAt === 'string' &&
          !openKeys?.has(record.key),
      )
      // A date that cannot be read is left for the analyst to see.
      .filter(({ updatedAt }) => isRealDate(updatedAt))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter(
        ({ updatedAt }, index) =>
          (openKeys !== undefined && index >= MAX_COPIES) ||
          now - Date.parse(updatedAt) > MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
      )
      .map(({ key }) => key)
  )
}

/**
 * The pasted text, only when it reads as a dictionary: text that does not could
 * be rows of data, which are never stored.
 */
export function keptCsv(text: string): string {
  if (!text.trim()) {
    return ''
  }

  try {
    const { variables, warnings } = importCsvDictionaryText(text)

    return variables.length > 0 &&
      !warnings.some(({ code }) => code === 'missing_required_column')
      ? text
      : ''
  } catch {
    return ''
  }
}

export type StorageProblem = 'full' | 'blocked' | 'failed'

export function storageProblem(error: unknown): StorageProblem {
  const name = (error as { name?: unknown } | null)?.name

  return name === 'QuotaExceededError'
    ? 'full'
    : name === 'SecurityError' || name === 'InvalidStateError'
      ? 'blocked'
      : 'failed'
}
