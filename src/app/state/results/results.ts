// A results file is untrusted input: it is read and checked whole, and only
// counts ever reach the app's state. The same two checks serve an import, an
// opened project and a plan edited since: is the file consistent in itself, and
// does it fit the plan as it is now.
import schema from '../../../../docs/schemas/results-v1.schema.json'
import { fingerprint, type CleaningPlan } from '../../../core'
import type { LanguageCode } from '../../../i18n'
import { resultKey, type ResultMeasure } from '../../../renderers'
import { plannedResults } from '../../../renderers/r'
import { validatePlanForPreview } from '../appState'
import {
  contentFingerprint,
  derivePlan,
  type ProjectContent,
} from '../project/content'
import { isRealDate, readJsonInput } from '../project/input'
import type { Refusal } from '../project/messages'
import { findSchemaProblem, type Schema } from '../project/schema'

export const RESULTS_FORMAT = 'data-cleaning-syntax-results'
const RESULTS_VERSION = 1

export const COUNTS = [
  'eligible',
  'flagged',
  'notApplicable',
  'missingInformation',
] as const

export type ResultStatus = 'completed' | 'skipped' | 'failed' | 'unavailable'

export interface ResultCheck {
  stepId: string
  variables: string[]
  measure: ResultMeasure
  status: ResultStatus
  reason?: string
  eligible?: number
  flagged?: number
  notApplicable?: number
  missingInformation?: number
}

export interface ResultsDocument {
  format: typeof RESULTS_FORMAT
  schemaVersion: number
  projectId: string
  planRevision: number
  contentFingerprint: string
  checksFingerprint: string
  runId: string
  runAt: string
  versions: { app: string; r: string; dplyr: string }
  dataset: { rows: number; columns: number; variableNamesHash: string }
  weighted: false
  checks: ResultCheck[]
}

export type ReadResults = { document: ResultsDocument } | { refusal: Refusal }

// The published schema, without the rules that tie counts and reasons to a
// status: those are checked below, each with its own message.
const entrySchema = schema.properties.checks.items
const STRUCTURE = {
  ...schema,
  properties: {
    ...schema.properties,
    checks: {
      ...schema.properties.checks,
      items: {
        type: entrySchema.type,
        required: entrySchema.required,
        additionalProperties: false,
        properties: {
          ...entrySchema.properties,
          ...Object.fromEntries(COUNTS.map((name) => [name, {}])),
        },
      },
    },
  },
} as unknown as Schema

const REASONS = new Map<string, string[]>(
  entrySchema.allOf.flatMap((rule) => {
    const reasons = (
      rule.then.properties as { reason?: { enum: string[] } } | undefined
    )?.reason?.enum

    return reasons ? [[rule.if.properties.status.const, reasons]] : []
  }),
)

export function readResultsFile(input: string | Uint8Array): ReadResults {
  try {
    const read = readJsonInput(input)

    return 'refusal' in read ? read : checkResults(read.value)
  } catch {
    return refuse('unreadable')
  }
}

/** Everything that can be said of a results file without the plan. */
export function checkResults(value: unknown): ReadResults {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return refuse('not_results')
  }

  const file = value as Record<string, unknown>

  if (file.format !== RESULTS_FORMAT) {
    return refuse(
      file.format === 'data-cleaning-syntax-project'
        ? 'results_is_project'
        : 'metadata' in file && 'steps' in file
          ? 'results_is_plan'
          : 'not_results',
    )
  }

  if (
    typeof file.schemaVersion === 'number' &&
    file.schemaVersion > RESULTS_VERSION
  ) {
    return refuse('results_newer', {
      saved: file.schemaVersion,
      known: RESULTS_VERSION,
    })
  }

  if (file.weighted === true) {
    return refuse('results_weighted')
  }

  const problem = findSchemaProblem(file, STRUCTURE)

  if (problem) {
    return refuse('invalid_structure', {
      path: problem.path.slice(0, 200),
      rule: problem.keyword,
    })
  }

  const document = file as unknown as ResultsDocument

  if (!isRealDate(document.runAt)) {
    return refuse('invalid_date')
  }

  // A script made without a saved project says nothing about what it checks.
  if (
    (file.planRevision ?? null) === null ||
    (file.contentFingerprint ?? null) === null ||
    (file.checksFingerprint ?? null) === null
  ) {
    return refuse('results_no_identity')
  }

  const { rows, columns } = document.dataset

  if (![rows, columns].every(isCount)) {
    return refuse('results_bad_count', { check: 'dataset' })
  }

  const seen = new Set<string>()

  for (const entry of document.checks) {
    const key = resultKey(entry)

    if (seen.has(key)) {
      return refuse('results_duplicate_check', { check: named(entry) })
    }

    seen.add(key)
    const refusal = checkEntry(entry, rows)

    if (refusal) {
      return refuse(refusal, { check: named(entry) })
    }
  }

  return { document }
}

function checkEntry(
  entry: ResultCheck,
  rows: number,
): Refusal['code'] | undefined {
  const given = COUNTS.filter((name) => name in entry)

  if (entry.status !== 'completed') {
    if (given.length > 0) {
      return 'results_counts_without_completion'
    }

    return REASONS.get(entry.status)?.includes(entry.reason ?? '')
      ? undefined
      : 'results_bad_reason'
  }

  if ('reason' in entry) {
    return 'results_bad_reason'
  }

  if (given.length < COUNTS.length) {
    return 'results_counts_missing'
  }

  if (!COUNTS.every((name) => isCount(entry[name]))) {
    return 'results_bad_count'
  }

  const { eligible, flagged, notApplicable, missingInformation } =
    entry as Required<ResultCheck>

  if (eligible + notApplicable + missingInformation !== rows) {
    return 'results_not_adding_up'
  }

  if (flagged > eligible) {
    return 'results_flagged_above_eligible'
  }

  return eligible === 0 ? 'results_nothing_eligible' : undefined
}

const isCount = (value: unknown) =>
  Number.isSafeInteger(value) && Number(value) >= 0

// Text from the file, shown as text, and short.
const named = ({ stepId, variables }: ResultCheck) =>
  `${stepId} (${variables.join(', ')})`.slice(0, 200)

/** What results are compared with: the project and its plan as they are now. */
export interface ResultsTarget {
  projectId: string
  revision: number
  content: ProjectContent
  plan?: CleaningPlan
}

export function resultsTarget(
  content: ProjectContent,
  identity: { projectId: string; createdAt: string; revision: number },
): ResultsTarget {
  const { plan } = derivePlan(content, {
    ...identity,
    contentFingerprint: contentFingerprint(content),
  })

  return {
    projectId: identity.projectId,
    revision: identity.revision,
    content,
    plan,
  }
}

/** Why the results do not fit the plan as it is now, if they do not. */
export function fitResults(
  document: ResultsDocument,
  { projectId, revision, content, plan }: ResultsTarget,
): Refusal | undefined {
  if (document.projectId !== projectId) {
    return { code: 'results_other_project' }
  }

  if (!plan || !validatePlanForPreview(plan)?.valid) {
    return { code: 'results_no_plan' }
  }

  // The interface language alone may differ between the script and now.
  if (
    document.checksFingerprint !== plan.metadata.checksFingerprint ||
    scriptLanguage(document, content) === undefined
  ) {
    return {
      code: 'results_other_revision',
      params: { saved: document.planRevision, current: revision },
    }
  }

  const planned = new Map(
    plannedResults(plan).map((entry) => [resultKey(entry), entry]),
  )
  const unknown = document.checks.find(
    (entry) => !planned.has(resultKey(entry)),
  )

  if (unknown) {
    return {
      code: 'results_unknown_check',
      params: { check: named(unknown) },
    }
  }

  const given = new Map(
    document.checks.map((entry) => [resultKey(entry), entry]),
  )

  for (const [key, entry] of planned) {
    const result = given.get(key)
    const check = named({ ...entry, status: 'completed' })

    if (!result) {
      return { code: 'results_missing_check', params: { check } }
    }

    const agrees = entry.unavailable
      ? result.status === 'unavailable' && result.reason === entry.unavailable
      : result.status !== 'unavailable'

    if (!agrees) {
      return { code: 'results_availability', params: { check } }
    }
  }

  return undefined
}

/** The interface language the script was made in, if it fits this content. */
export function scriptLanguage(
  document: ResultsDocument,
  content: ProjectContent,
): LanguageCode | undefined {
  return (['en', 'fr'] as const).find(
    (language) =>
      contentFingerprint({ ...content, language }) ===
      document.contentFingerprint,
  )
}

/** Tells one set of results from another, for what is saved and kept. */
export function resultsMark(
  results: ResultsDocument | undefined,
): string | undefined {
  return results ? fingerprint(results) : undefined
}

function refuse(
  code: Refusal['code'],
  params?: Refusal['params'],
): { refusal: Refusal } {
  return { refusal: { code, ...(params ? { params } : {}) } }
}
