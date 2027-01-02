// IndexedDB, not localStorage: a project with a large dictionary is beyond the
// few megabytes that localStorage holds.
const DATABASE = 'data-cleaning-syntax-app'
const COPIES = 'autosaves'
// Counts deletions of all stored data, so that no tab writes deleted work back.
const META = 'meta'
const DELETIONS = 'deletions'
// The last request to delete everything that was carried out.
const APPLIED = 'applied'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)

    request.onupgradeneeded = () => {
      request.result.createObjectStore(COPIES, { keyPath: 'key' })
      request.result.createObjectStore(META)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** Runs one transaction; `body` returns how to read the result afterwards. */
async function transaction<T>(
  mode: IDBTransactionMode,
  body: (
    copies: IDBObjectStore,
    meta: IDBObjectStore,
    attempt: (action: () => void) => void,
  ) => () => T,
): Promise<T> {
  const database = await open()

  try {
    return await new Promise<T>((resolve, reject) => {
      const current = database.transaction([COPIES, META], mode)
      let failure: unknown
      // Keeps the reason, which an aborted transaction would not report.
      const attempt = (action: () => void) => {
        try {
          action()
        } catch (error) {
          failure = error
          current.abort()
        }
      }
      let result: () => T

      current.oncomplete = () => resolve(result())
      current.onabort = () => reject(failure ?? current.error)
      attempt(() => {
        result = body(
          current.objectStore(COPIES),
          current.objectStore(META),
          attempt,
        )
      })
    })
  } finally {
    database.close()
  }
}

export function readStored(): Promise<{
  records: unknown[]
  deletions: number
}> {
  return transaction('readonly', (copies, meta) => {
    const records = copies.getAll()
    const deletions = meta.get(DELETIONS)

    return () => ({
      records: records.result,
      deletions: Number(deletions.result ?? 0),
    })
  })
}

/**
 * Writes or removes one copy, unless all data was deleted since `deletions` was
 * read. Returns whether it did.
 */
export function writeCopy(
  key: string,
  record: object | undefined,
  deletions: number,
  replaces: string[],
): Promise<boolean> {
  return transaction('readwrite', (copies, meta, attempt) => {
    let written = false
    const count = meta.get(DELETIONS)

    count.onsuccess = () =>
      attempt(() => {
        if (Number(count.result ?? 0) !== deletions) {
          return
        }

        if (record) {
          copies.put(record)
        } else {
          copies.delete(key)
        }

        replaces.forEach((other) => copies.delete(other))
        written = true
      })

    return () => written
  })
}

export function removeCopies(keys: string[]): Promise<void> {
  return transaction('readwrite', (copies) => {
    keys.forEach((key) => copies.delete(key))

    return () => undefined
  })
}

/** Deletes every copy, once for each request however often it is carried out. */
export function removeAll(request: string): Promise<void> {
  return transaction('readwrite', (copies, meta, attempt) => {
    const applied = meta.get(APPLIED)
    const count = meta.get(DELETIONS)

    count.onsuccess = () =>
      attempt(() => {
        if (applied.result === request) {
          return
        }

        copies.clear()
        meta.put(Number(count.result ?? 0) + 1, DELETIONS)
        meta.put(request, APPLIED)
      })

    return () => undefined
  })
}

const LOCK = 'data-cleaning-syntax-app:copy:'

/** Marks a copy as belonging to this tab for as long as the page lives. */
export function holdCopy(key: string): void {
  void navigator.locks?.request(LOCK + key, () => new Promise(() => undefined))
}

/** The copies of open tabs, or undefined where the browser cannot tell. */
export async function openCopies(): Promise<Set<string> | undefined> {
  if (!navigator.locks) {
    return undefined
  }

  const { held = [] } = await navigator.locks.query()

  return new Set(
    held.flatMap(({ name }) =>
      name?.startsWith(LOCK) ? [name.slice(LOCK.length)] : [],
    ),
  )
}
