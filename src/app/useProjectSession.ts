// What the project keeps beside its content: identity, revision, import
// warnings, review history and what was last saved.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { DictionaryImportWarning } from '../importers'
import type { SavedMark } from './state/autosave/record'
import { BUILD_ID } from './state/buildId'
import {
  checksFingerprint,
  contentFingerprint,
  createProjectId,
  trackRevision,
  type ProjectContent,
} from './state/project/content'
import {
  emptyHistory,
  recordHistory,
  type HISTORY_CODES,
} from './state/project/history'
import type { MessageParams, Refusal } from './state/project/messages'
import { saveProject, type SavedProject } from './state/project/projectFile'
import { hasWorkAtRisk } from './state/project/session'
import {
  resultsMark,
  resultsTarget,
  type ResultsDocument,
} from './state/results/results'
import { downloadFile } from './download'

export interface SessionEvent {
  code: (typeof HISTORY_CODES)[number]
  params?: MessageParams
}

export type SaveOutcome =
  | { ok: true; filename: string }
  | { ok: false; reasons: Refusal[] }

function newOrigin() {
  return { projectId: createProjectId(), createdAt: new Date().toISOString() }
}

export function useProjectSession(content: ProjectContent) {
  const [origin, setOrigin] = useState(newOrigin)
  const fingerprint = useMemo(
    () => contentFingerprint(content),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [content.decisions, content.language, content.project],
  )
  const [lastMark, setLastMark] = useState(() => ({
    revision: 1,
    contentFingerprint: fingerprint,
  }))
  // Adjusted while rendering, so that no output ever shows an old revision.
  // The language lives in its own context, so setters cannot count instead.
  const mark = trackRevision(lastMark, fingerprint)

  if (mark !== lastMark) {
    setLastMark(mark)
  }

  const identity = useMemo(
    () => ({
      ...origin,
      revision: mark.revision,
      contentFingerprint: mark.contentFingerprint,
      // Without it a results script says nothing about what it checks.
      checksFingerprint: checksFingerprint(content),
    }),
    // The content is covered by its fingerprint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mark.contentFingerprint, mark.revision, origin],
  )
  const [importWarnings, setImportWarnings] = useState<
    DictionaryImportWarning[]
  >([])
  const [history, setHistory] = useState(emptyHistory)
  // Beside the content: importing results raises no revision.
  const [results, setResults] = useState<ResultsDocument>()
  const [saved, setSaved] = useState<SavedMark>()
  // Read by events that finish after the render that started them.
  const latest = useRef({ content, mark, saved, results, origin })

  useEffect(() => {
    latest.current = { content, mark, saved, results, origin }
  })

  const add = (events: SessionEvent[], revision: number) => {
    const at = new Date().toISOString()

    setHistory((current) =>
      events.reduce(
        (list, event) => recordHistory(list, { at, revision, ...event }),
        current,
      ),
    )
  }

  return {
    identity,
    importWarnings,
    setImportWarnings,
    history,
    saved,
    savedRevision: saved?.revision,
    /** Everything a project file holds. */
    project: {
      ...content,
      projectId: origin.projectId,
      createdAt: origin.createdAt,
      revision: mark.revision,
      importWarnings,
      history,
      results,
    },
    contentFingerprint: mark.contentFingerprint,
    results,
    atRisk:
      hasWorkAtRisk(content, saved?.contentFingerprint) ||
      resultsMark(results) !== saved?.results,
    /** The content as it is now, for use after waiting. */
    current: () => latest.current.content,
    currentlyAtRisk: () =>
      hasWorkAtRisk(
        latest.current.content,
        latest.current.saved?.contentFingerprint,
      ) ||
      resultsMark(latest.current.results) !== latest.current.saved?.results,
    /** What results are compared with, for use after waiting. */
    currentTarget: () =>
      resultsTarget(latest.current.content, {
        ...latest.current.origin,
        revision: latest.current.mark.revision,
      }),
    currentResults: () => latest.current.results,
    takeResults(next: ResultsDocument) {
      setResults(next)
      latest.current = { ...latest.current, results: next }
      add(
        [{ code: 'results_imported', params: { run: next.runId } }],
        latest.current.mark.revision,
      )
    },
    /** Notes what is about to change the content to `next`. */
    record(next: Partial<ProjectContent>, ...events: SessionEvent[]) {
      const now = latest.current

      if (
        contentFingerprint({ ...now.content, ...next }) !==
        now.mark.contentFingerprint
      ) {
        add(events, now.mark.revision + 1)
      }
    },
    save(): SaveOutcome {
      const at = new Date().toISOString()
      const withSave = recordHistory(history, {
        at,
        revision: mark.revision,
        code: 'project_saved',
      })
      const result = saveProject(
        {
          ...content,
          projectId: origin.projectId,
          createdAt: origin.createdAt,
          revision: mark.revision,
          importWarnings,
          history: withSave,
          results,
        },
        BUILD_ID,
      )

      if (!result.ok) {
        return result
      }

      downloadFile(result.filename, result.content, 'application/json')
      setHistory(withSave)
      setSaved({ ...mark, results: resultsMark(results) })

      return { ok: true, filename: result.filename }
    },
    /** Takes on an opened project; the caller sets its content. */
    load(
      project: SavedProject,
      source: 'project' | 'plan' | 'restore',
      restoredMark?: SavedMark,
    ) {
      const opened = {
        revision: project.revision,
        contentFingerprint: contentFingerprint(project),
      }

      setOrigin({
        projectId: project.projectId,
        createdAt: project.createdAt,
      })
      setLastMark(opened)
      setImportWarnings(project.importWarnings)
      setResults(project.results)
      setHistory(
        source === 'restore'
          ? project.history
          : recordHistory(project.history, {
              at: new Date().toISOString(),
              revision: project.revision,
              code: source === 'plan' ? 'plan_converted' : 'project_opened',
            }),
      )
      // A converted plan has never been saved as a project.
      setSaved(
        source === 'restore'
          ? restoredMark
          : source === 'project'
            ? { ...opened, results: resultsMark(project.results) }
            : undefined,
      )
    },
    /** A new project with the given content. */
    reset(content: ProjectContent) {
      setOrigin(newOrigin())
      setLastMark({
        revision: 1,
        contentFingerprint: contentFingerprint(content),
      })
      setImportWarnings([])
      setHistory(emptyHistory())
      setResults(undefined)
      setSaved(undefined)
    },
  }
}
