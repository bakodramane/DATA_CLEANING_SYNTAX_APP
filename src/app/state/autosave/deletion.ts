// A confirmed deletion must not be lost when the page is left before IndexedDB
// has done it. It is first written down in localStorage, which is immediate, and
// is carried out before anything is read, offered or written again.
import { removeAll, removeCopies } from './store'

const ALL = 'data-cleaning-syntax-app.delete-all'
const COPY = 'data-cleaning-syntax-app.delete-copy.'

export interface PendingDeletions {
  /** Identifies one request to delete everything. */
  all?: string
  copies: string[]
}

// Requests that could not be written down: they last as long as the page.
let unrecorded: PendingDeletions = { copies: [] }

export function isDeletionKey(key: string | null): boolean {
  return key === ALL || Boolean(key?.startsWith(COPY))
}

function recorded(): PendingDeletions {
  try {
    const { localStorage } = window

    return {
      all: localStorage.getItem(ALL) ?? undefined,
      copies: Array.from({ length: localStorage.length }, (_, index) =>
        localStorage.key(index),
      ).flatMap((key) =>
        key?.startsWith(COPY) ? [key.slice(COPY.length)] : [],
      ),
    }
  } catch {
    return { copies: [] }
  }
}

export function pendingDeletions(): PendingDeletions {
  const stored = recorded()

  return {
    all: stored.all ?? unrecorded.all,
    copies: [...new Set([...stored.copies, ...unrecorded.copies])],
  }
}

/** Whether a request is outstanding that leaving the page would lose. */
export function wouldBeLost(): boolean {
  return Boolean(unrecorded.all) || unrecorded.copies.length > 0
}

/** Writes down a request, before anything else is done about it. */
export function requestDeletion(target: { all: string } | { copy: string }) {
  try {
    if ('all' in target) {
      window.localStorage.setItem(ALL, target.all)
    } else {
      window.localStorage.setItem(COPY + target.copy, '1')
    }
  } catch {
    if ('all' in target) {
      unrecorded.all = target.all
    } else {
      unrecorded.copies.push(target.copy)
    }
  }
}

function forget(done: PendingDeletions) {
  unrecorded = {
    all: unrecorded.all === done.all ? undefined : unrecorded.all,
    copies: unrecorded.copies.filter((key) => !done.copies.includes(key)),
  }

  try {
    // A newer request, made in another tab meanwhile, stays.
    if (done.all && window.localStorage.getItem(ALL) === done.all) {
      window.localStorage.removeItem(ALL)
    }

    done.copies.forEach((key) => window.localStorage.removeItem(COPY + key))
  } catch {
    // Carrying a request out again changes nothing.
  }
}

/**
 * Carries out every outstanding request. A request is forgotten only when done;
 * a failure is thrown and it stays. Says whether everything was deleted.
 */
export async function completeDeletions(): Promise<boolean> {
  const pending = pendingDeletions()

  if (pending.all) {
    await removeAll(pending.all)
  }

  if (pending.copies.length > 0) {
    await removeCopies(pending.copies)
  }

  forget(pending)

  return Boolean(pending.all)
}
