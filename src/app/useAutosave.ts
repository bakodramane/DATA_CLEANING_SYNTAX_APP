// Keeps a copy of the work in this browser, offers it back, and removes it.
// This is not saving the project file: "unsaved changes" stays.
import { useEffect, useMemo, useRef, useState } from 'react'
import { BUILD_ID } from './state/buildId'
import {
  createAutosave,
  type Autosave,
  keptCsv,
  prunableKeys,
  readAutosave,
  storageProblem,
  type ManualDraft,
  type ReadAutosave,
  type SavedMark,
  type StorageProblem,
} from './state/autosave/record'
import {
  holdCopy,
  openCopies,
  readStored,
  removeAll,
  removeCopies,
  writeCopy,
} from './state/autosave/store'
import { createProjectId } from './state/project/content'
import type { Refusal } from './state/project/messages'
import { saveProject, type SavedProject } from './state/project/projectFile'
import type { WorkflowStepId } from './state/workflowTypes'

export interface Work {
  project: SavedProject
  contentFingerprint: string
  saved?: SavedMark
  step: WorkflowStepId
  csvText: string
  manual: ManualDraft
  comparison?: Autosave['comparison']
  /** Nothing that would be missed, pasted text aside. */
  empty: boolean
}

export interface StoredCopy {
  key: string
  raw: unknown
  read: ReadAutosave
}

export type AutosaveState =
  | { state: 'idle' | 'pending' | 'off' | 'deleted' }
  | { state: 'kept'; at: string }
  | { state: 'error'; problem: StorageProblem | 'refused'; reason?: Refusal }

// One copy per page, so that tabs never write over each other.
const pageKey = createProjectId()
const PREFERENCE = 'data-cleaning-syntax-app.autosave'
const CHANNEL = 'data-cleaning-syntax-app'

function preferred(): boolean {
  try {
    return window.localStorage.getItem(PREFERENCE) !== 'off'
  } catch {
    return true
  }
}

const workSignature = (work: Work, csvText = work.csvText) =>
  JSON.stringify([
    work.contentFingerprint,
    csvText,
    work.manual,
    work.comparison,
  ])

const fullSignature = (work: Work) =>
  JSON.stringify([workSignature(work), work.step, work.saved])

export function useAutosave(work: Work) {
  const [enabled, setEnabledState] = useState(preferred)
  // After all stored data is deleted, until the analyst asks again.
  const [paused, setPaused] = useState(false)
  const [ready, setReady] = useState(false)
  const [copies, setCopies] = useState<StoredCopy[]>([])
  // Old copies removed when this page was loaded.
  const [removed, setRemoved] = useState(0)
  const [outcome, setOutcome] = useState<{
    at?: string
    work?: string
    full?: string
    problem?: StorageProblem | 'refused'
    reason?: Refusal
  }>({})
  const latest = useRef(work)
  const control = useRef({
    enabled,
    paused,
    deletions: 0,
    held: undefined as string | undefined,
    replaces: [] as string[],
  })
  const queue = useRef(Promise.resolve())
  const scanned = useRef(false)

  useEffect(() => {
    latest.current = work
    control.current.enabled = enabled
    control.current.paused = paused
  })

  const pause = () => {
    control.current.paused = true
    control.current.held = undefined
    setPaused(true)
    setCopies([])
    setOutcome({})
  }

  const write = async () => {
    const now = latest.current
    const state = control.current

    if (!state.enabled || state.paused) {
      return
    }

    try {
      let record: object | undefined
      const csvText = keptCsv(now.csvText)

      if (!now.empty || csvText) {
        const file = saveProject(now.project, BUILD_ID)

        if (!file.ok) {
          setOutcome({ problem: 'refused', reason: file.reasons[0] })
          return
        }

        record = createAutosave({
          key: pageKey,
          updatedAt: new Date().toISOString(),
          surveyName: now.project.project.surveyName,
          revision: now.project.revision,
          saved: now.saved,
          step: now.step,
          csvText,
          manual: now.manual,
          comparison: now.comparison,
          file: file.content,
        })
      }

      // The copy restored from is removed only along with writing its successor.
      const replaces = record ? state.replaces : []

      if (await writeCopy(pageKey, record, state.deletions, replaces)) {
        if (record) {
          state.replaces = []
        }
        state.held = workSignature(now, csvText)
        setOutcome({
          at: record ? new Date().toISOString() : undefined,
          work: state.held,
          full: fullSignature({ ...now, csvText }),
        })
      } else {
        pause()
      }
    } catch (error) {
      setOutcome({ problem: storageProblem(error) })
    }
  }

  /** Writes now. Says whether what is on screen is held. */
  const flush = async () => {
    queue.current = queue.current.then(write)
    await queue.current

    return control.current.held === workSignature(latest.current)
  }

  const flushRef = useRef(flush)
  useEffect(() => {
    flushRef.current = flush
  })

  // Before anything is written, what is already stored is read.
  useEffect(() => {
    if (scanned.current) {
      return
    }

    scanned.current = true
    holdCopy(pageKey)
    void (async () => {
      try {
        const { records, deletions } = await readStored()
        control.current.deletions = deletions
        const open = await openCopies()
        const old = prunableKeys(records, open, Date.now())
        await removeCopies(old)
        setRemoved(old.length)

        setCopies(
          records
            .map((raw) => ({
              raw,
              key: String((raw as { key?: unknown }).key),
            }))
            .filter(
              ({ key }) =>
                key !== pageKey && !open?.has(key) && !old.includes(key),
            )
            .map(({ raw, key }) => ({
              key,
              raw,
              read: readAutosave(raw, {
                build: BUILD_ID,
                language: 'en',
                newProjectId: pageKey,
              }),
            }))
            .sort((a, b) => updatedAt(b).localeCompare(updatedAt(a))),
        )
      } catch (error) {
        setOutcome({ problem: storageProblem(error) })
      }

      setReady(true)
    })()
  }, [])

  const full = fullSignature(work)

  useEffect(() => {
    if (!ready || !enabled || paused) {
      return
    }

    const timer = window.setTimeout(() => void flushRef.current(), 500)

    return () => window.clearTimeout(timer)
  }, [ready, enabled, paused, full, work.project.history])

  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === 'hidden') {
        void flushRef.current()
      }
    }
    const leaving = () => void flushRef.current()
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', leaving)
    const channel =
      typeof BroadcastChannel === 'undefined'
        ? undefined
        : new BroadcastChannel(CHANNEL)

    if (channel) {
      channel.onmessage = () => pause()
    }

    return () => {
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', leaving)
      channel?.close()
    }
  }, [])

  const resume = async () => {
    try {
      control.current.deletions = (await readStored()).deletions
    } catch (error) {
      setOutcome({ problem: storageProblem(error) })
    }

    control.current.paused = false
    setPaused(false)
  }

  // Pasted text that is not kept does not hold the status back.
  const kept = useMemo(() => keptCsv(work.csvText), [work.csvText])
  const nothing = work.empty && !kept
  const textNotKept = work.csvText.trim() !== '' && !kept
  const status: AutosaveState = paused
    ? { state: 'deleted' }
    : !enabled
      ? { state: 'off' }
      : outcome.problem
        ? {
            state: 'error',
            problem: outcome.problem,
            reason: outcome.reason,
          }
        : outcome.full !== fullSignature({ ...work, csvText: kept })
          ? { state: nothing ? 'idle' : 'pending' }
          : outcome.at
            ? { state: 'kept', at: outcome.at }
            : { state: 'idle' }

  return {
    status,
    textNotKept,
    removed,
    enabled: enabled && !paused,
    /** Whether the work on screen is in storage. */
    holds: outcome.work === workSignature(work),
    copies,
    flush,
    resume,
    setEnabled(next: boolean) {
      try {
        window.localStorage.setItem(PREFERENCE, next ? 'on' : 'off')
      } catch {
        // The choice then lasts as long as the page.
      }

      control.current.enabled = next
      setEnabledState(next)

      if (next) {
        void resume()
      }
    },
    /** Closes the offer. Nothing is deleted. */
    dismiss: () => setCopies([]),
    /** The copy is taken over by this tab, and removed once rewritten. */
    async take(copy: StoredCopy) {
      // Without a way to tell whether its tab is open, it is left where it is.
      if (await openCopies()) {
        control.current.replaces.push(copy.key)
      }

      setCopies([])
    },
    async remove(copy: StoredCopy) {
      try {
        await removeCopies([copy.key])
        setCopies((current) => current.filter(({ key }) => key !== copy.key))
      } catch (error) {
        setOutcome({ problem: storageProblem(error) })
      }
    },
    async deleteAll() {
      // Stopped first, so that nothing is written after the deletion.
      control.current.paused = true

      try {
        await removeAll()
        pause()
        const channel = new BroadcastChannel(CHANNEL)
        channel.postMessage('deleted')
        channel.close()
      } catch (error) {
        control.current.paused = paused
        setOutcome({ problem: storageProblem(error) })
      }
    },
  }
}

function updatedAt({ raw }: StoredCopy): string {
  return String((raw as { updatedAt?: unknown }).updatedAt ?? '')
}
