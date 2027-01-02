// The project file: the analyst's inputs, and nothing derived from them. It is
// read as untrusted input, and reading never throws.
import planSchema from '../../../../docs/schemas/cleaning-plan-v1.schema.json'
import projectV1Schema from '../../../../docs/schemas/project-v1.schema.json'
import projectSchema from '../../../../docs/schemas/project-v2.schema.json'
import type { CleaningPlan } from '../../../core'
import type { LanguageCode } from '../../../i18n'
import type { DictionaryImportWarning } from '../../../importers'
import { loadDefaultRules, RULE_LIBRARY_VERSION } from '../../../rules'
import { slugify } from '../appState'
import type { DecisionState, ProjectMetadata } from '../workflowTypes'
import type { ProjectContent } from './content'
import type { ReviewHistory } from './history'
import { isRealDate, readJsonInput } from './input'
import type { Notice, Refusal } from './messages'
import {
  migrateProject,
  PROJECT_MIGRATIONS,
  PROJECT_SCHEMA_VERSION,
  type Migrations,
  type ProjectDocument,
} from './migrations'
import { IDENTIFIER_RULE_ID } from '../recordChecks'
import { convertPlan } from './planImport'
import { checkResults, type ResultsDocument } from '../results/results'
import { findSchemaProblem, type Schema } from './schema'

export const PROJECT_FORMAT = 'data-cleaning-syntax-project'

export interface SavedProject extends ProjectContent {
  projectId: string
  revision: number
  createdAt: string
  importWarnings: DictionaryImportWarning[]
  history: ReviewHistory
  /** The counts of an imported results file. */
  results?: ResultsDocument
}

export type OpenResult =
  | {
      ok: true
      source: 'project' | 'plan'
      project: SavedProject
      notices: Notice[]
    }
  | { ok: false; reasons: Refusal[] }

export interface OpenOptions {
  /** The build of the running app. */
  build?: string
  /** Used only for a plan, which records neither of these. */
  language: LanguageCode
  newProjectId: string
  migrations?: Migrations
}

interface ProjectFile {
  format: typeof PROJECT_FORMAT
  schemaVersion: number
  appBuild?: string
  ruleLibraryVersion: string
  projectId: string
  revision: number
  createdAt: string
  language: LanguageCode
  project: ProjectMetadata
  variables: DecisionState['variables']
  overrides: DecisionState['overrides']
  removedDecisions: DecisionState['removed']
  nextVariableNumber: number
  record: DecisionState['record']
  consistencyRules: DecisionState['consistencyRules']
  nextRuleNumber: number
  importWarnings: DictionaryImportWarning[]
  history: ReviewHistory
  results?: unknown
}

export type SaveResult =
  | { ok: true; filename: string; content: string }
  | { ok: false; reasons: Refusal[] }

/** Never gives a file that could not be opened again. */
export function saveProject(saved: SavedProject, build?: string): SaveResult {
  const { decisions } = saved
  const file: ProjectFile = {
    format: PROJECT_FORMAT,
    schemaVersion: PROJECT_SCHEMA_VERSION,
    ...(build ? { appBuild: build } : {}),
    ruleLibraryVersion: RULE_LIBRARY_VERSION,
    projectId: saved.projectId,
    revision: saved.revision,
    createdAt: saved.createdAt,
    language: saved.language,
    project: saved.project,
    variables: decisions.variables.map((entry) =>
      mapColumns(entry, Object.entries),
    ) as ProjectFile['variables'],
    overrides: decisions.overrides,
    removedDecisions: decisions.removed,
    nextVariableNumber: decisions.nextVariableNumber,
    record: decisions.record,
    consistencyRules: decisions.consistencyRules,
    nextRuleNumber: decisions.nextRuleNumber,
    importWarnings: saved.importWarnings,
    history: saved.history,
    ...(saved.results ? { results: saved.results } : {}),
  }
  const content = `${JSON.stringify(file, null, 2)}\n`
  const check = openProject(content, {
    language: saved.language,
    newProjectId: saved.projectId,
  })

  return check.ok
    ? {
        ok: true,
        filename: `${slugify(saved.project.surveyName)}.cleaning-project.json`,
        content,
      }
    : check
}

export function openProject(
  input: string | Uint8Array,
  options: OpenOptions,
): OpenResult {
  try {
    const read = readJsonInput(input)

    if ('refusal' in read) {
      return refused(read.refusal)
    }

    const document = read.value

    if (!isObject(document)) {
      return refused({ code: 'not_a_project' })
    }

    if (document.format === PROJECT_FORMAT) {
      return openProjectDocument(document, options)
    }

    if ('metadata' in document && 'steps' in document) {
      return openPlanDocument(document, options)
    }

    return refused({ code: 'not_a_project' })
  } catch {
    return refused({ code: 'unreadable' })
  }
}

function openProjectDocument(
  document: ProjectDocument,
  options: OpenOptions,
): OpenResult {
  const version = document.schemaVersion

  if (typeof version !== 'number' || !Number.isInteger(version)) {
    return refused({
      code: 'invalid_structure',
      params: { path: '/schemaVersion', rule: 'type' },
    })
  }

  if (version > PROJECT_SCHEMA_VERSION) {
    return refused({
      code: 'newer_version',
      params: { saved: version, known: PROJECT_SCHEMA_VERSION },
    })
  }

  // An older file is checked against its own schema first, so that a migration
  // never writes over something the file holds.
  const oldProblem =
    version === 1
      ? findSchemaProblem(document, projectV1Schema as Schema)
      : null

  if (oldProblem) {
    return refused(structure(oldProblem))
  }

  const current = migrateProject(
    document,
    version,
    options.migrations ?? PROJECT_MIGRATIONS,
  )

  if (!current) {
    return refused({ code: 'unsupported_version', params: { saved: version } })
  }

  const problem = findSchemaProblem(current, projectSchema as Schema)

  if (problem) {
    return refused(structure(problem))
  }

  const file = current as unknown as ProjectFile
  const inconsistency = findInconsistency(file)

  if (inconsistency) {
    return refused(inconsistency)
  }

  const project: SavedProject = {
    projectId: file.projectId,
    revision: file.revision,
    createdAt: file.createdAt,
    language: file.language,
    project: file.project,
    decisions: {
      variables: file.variables.map((entry) =>
        // Defines even __proto__ as an ordinary property.
        mapColumns(entry, Object.fromEntries),
      ) as ProjectFile['variables'],
      overrides: file.overrides,
      removed: file.removedDecisions,
      nextVariableNumber: file.nextVariableNumber,
      record: file.record,
      consistencyRules: file.consistencyRules,
      nextRuleNumber: file.nextRuleNumber,
    },
    importWarnings: file.importWarnings,
    history: file.history,
  }
  const notices: Notice[] = []

  if (file.results !== undefined) {
    const read = checkResults(file.results)

    if ('refusal' in read) {
      notices.push({
        code: 'results_not_read',
        params: { ...read.refusal.params, code: read.refusal.code },
      })
    } else {
      project.results = read.document
    }
  }

  if (file.appBuild !== options.build) {
    notices.push({
      code: 'app_build_differs',
      params: {
        saved: file.appBuild ?? '?',
        current: options.build ?? '?',
      },
    })
  }

  if (file.ruleLibraryVersion !== RULE_LIBRARY_VERSION) {
    notices.push({
      code: 'rule_library_differs',
      params: {
        saved: file.ruleLibraryVersion,
        current: RULE_LIBRARY_VERSION,
      },
    })
  }

  if (version === 1) {
    notices.push(...recordKeyNotices(project.decisions))
  }

  notices.push(...unknownRuleNotices(project.decisions))

  return { ok: true, source: 'project', project, notices }
}

function openPlanDocument(
  document: ProjectDocument,
  options: OpenOptions,
): OpenResult {
  const problem = findSchemaProblem(document, planSchema as Schema)

  if (problem) {
    return refused(structure(problem))
  }

  const plan = document as unknown as CleaningPlan

  if (!isRealDate(plan.metadata.createdAt)) {
    return refused({ code: 'invalid_date' })
  }

  const { project, notices } = convertPlan(plan, options)

  if (plan.metadata.appBuild !== options.build) {
    notices.push({
      code: 'app_build_differs',
      params: {
        saved: plan.metadata.appBuild ?? '?',
        current: options.build ?? '?',
      },
    })
  }

  notices.push(...unknownRuleNotices(project.decisions))

  return { ok: true, source: 'plan', project, notices }
}

// In a file, the dictionary's columns are pairs: a column name is then a value
// and may be anything, such as "constructor".
function mapColumns(
  entry: DecisionState['variables'][number],
  convert: (columns: any) => unknown, // eslint-disable-line @typescript-eslint/no-explicit-any
) {
  const source = entry.variable.sourceMetadata

  if (!source) {
    return entry
  }

  const { originalColumns, unmappedColumns } = source

  return {
    ...entry,
    variable: {
      ...entry.variable,
      sourceMetadata: {
        ...source,
        ...(originalColumns
          ? { originalColumns: convert(originalColumns) }
          : {}),
        ...(unmappedColumns
          ? { unmappedColumns: convert(unmappedColumns) }
          : {}),
      },
    },
  }
}

// What a schema cannot say.
function findInconsistency(file: ProjectFile): Refusal | undefined {
  const dates = [file.createdAt, ...file.history.entries.map(({ at }) => at)]

  if (!dates.every(isRealDate)) {
    return { code: 'invalid_date' }
  }

  const ids = new Set<string>()

  for (const { id } of file.variables) {
    if (ids.has(id)) {
      return { code: 'duplicate_id', params: { id } }
    }

    ids.add(id)
  }

  for (const { id, variable } of file.variables) {
    const source = variable.sourceMetadata

    for (const columns of [
      source?.originalColumns,
      source?.unmappedColumns,
    ] as unknown as Array<Array<[string, string]> | undefined>) {
      if (columns && new Map(columns).size !== columns.length) {
        return { code: 'duplicate_id', params: { id } }
      }
    }
  }

  const ruleIds = new Set<string>()

  for (const { id } of file.consistencyRules) {
    if (ruleIds.has(id)) {
      return { code: 'duplicate_id', params: { id } }
    }

    ruleIds.add(id)
  }

  if (
    file.record.key.some((id) => !ids.has(id)) ||
    [...ruleIds].some((id) => Number(id.slice(1)) >= file.nextRuleNumber)
  ) {
    return { code: 'inconsistent_ids' }
  }

  const known = [
    ...ids,
    ...file.removedDecisions.map((d) => d.variableId),
    ...file.consistencyRules.flatMap((rule) => rule.refs.map(({ id }) => id)),
  ]
  const stray = Object.keys(file.overrides).find((id) => !ids.has(id))

  // A later variable must never take over the ID of an earlier one.
  if (
    stray !== undefined ||
    known.some((id) => Number(id.slice(1)) >= file.nextVariableNumber)
  ) {
    return { code: 'inconsistent_ids' }
  }

  return undefined
}

// What an older project loses: duplicate checks now need the unit and key.
function recordKeyNotices({ variables, overrides }: DecisionState): Notice[] {
  if (variables.length === 0) {
    return []
  }

  return [
    { code: 'record_key_needed' },
    ...variables
      .filter(({ id }) => overrides[id]?.[IDENTIFIER_RULE_ID] === 'deselected')
      .map(
        ({ variable }): Notice => ({
          code: 'duplicate_deselected_kept',
          params: { variable: variable.name },
        }),
      ),
  ]
}

// Kept, never dropped, and always listed.
function unknownRuleNotices({
  variables,
  overrides,
  removed,
}: DecisionState): Notice[] {
  const known = new Set(
    loadDefaultRules()
      .filter((rule) => (rule.scope ?? 'variable') === 'variable')
      .map((rule) => rule.id),
  )
  const names = new Map(variables.map((v) => [v.id, v.variable.name]))

  return [
    ...Object.entries(overrides).flatMap(([id, own]) =>
      Object.entries(own).map(([ruleId, decision]) => ({
        variable: names.get(id)!,
        ruleId,
        decision,
      })),
    ),
    ...removed.map(({ variableName, ruleId, decision }) => ({
      variable: variableName,
      ruleId,
      decision,
    })),
  ]
    .filter(({ ruleId }) => !known.has(ruleId))
    .map((params) => ({ code: 'unknown_rule_decision', params }))
}

function structure({ path, keyword }: { path: string; keyword: string }) {
  return {
    code: 'invalid_structure' as const,
    params: { path: path.slice(0, 200), rule: keyword },
  }
}

function refused(reason: Refusal): OpenResult {
  return { ok: false, reasons: [reason] }
}

function isObject(value: unknown): value is ProjectDocument {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
