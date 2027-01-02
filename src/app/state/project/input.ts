// A file is untrusted: its size, encoding, nesting, keys and numbers are
// checked before anything reads its content.
import type { Refusal } from './messages'

export const MAX_FILE_BYTES = 20 * 1024 * 1024
export const MAX_DEPTH = 32

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export type ReadResult = { value: unknown } | { refusal: Refusal }

export function readJsonInput(input: string | Uint8Array): ReadResult {
  const size =
    typeof input === 'string'
      ? input.length > MAX_FILE_BYTES
        ? input.length
        : new TextEncoder().encode(input).length
      : input.byteLength

  if (size > MAX_FILE_BYTES) {
    return refuse('too_large', { limit: MAX_FILE_BYTES / 1024 / 1024 })
  }

  let text: string

  if (typeof input === 'string') {
    text = input.replace(/^\uFEFF/, '')
  } else {
    try {
      // The decoder removes a byte order mark.
      text = new TextDecoder('utf-8', { fatal: true }).decode(input)
    } catch {
      return refuse('bad_encoding')
    }
  }

  if (nestingDepth(text) > MAX_DEPTH) {
    return refuse('too_deep', { limit: MAX_DEPTH })
  }

  let value: unknown

  try {
    value = JSON.parse(text)
  } catch {
    return refuse('not_json')
  }

  return checkValues(value) ?? { value }
}

// Counted on the text, so that nothing deep is ever built.
function nestingDepth(text: string): number {
  let depth = 0
  let deepest = 0
  let inString = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (inString) {
      if (character === '\\') {
        index += 1
      } else if (character === '"') {
        inString = false
      }
    } else if (character === '"') {
      inString = true
    } else if (character === '{' || character === '[') {
      depth += 1
      deepest = Math.max(deepest, depth)
    } else if (character === '}' || character === ']') {
      depth -= 1
    }
  }

  return deepest
}

// A dictionary may name a column anything. A plan holds the columns of each
// variable under their names; a project file holds them as pairs.
function columnRecords(root: unknown): Set<unknown> {
  const variables = (root as { variables?: unknown } | null)?.variables

  return new Set(
    (Array.isArray(variables) ? variables : []).flatMap((variable) => [
      variable?.sourceMetadata?.originalColumns,
      variable?.sourceMetadata?.unmappedColumns,
    ]),
  )
}

function checkValues(root: unknown): { refusal: Refusal } | undefined {
  const pending: unknown[] = [root]
  const columns = columnRecords(root)

  while (pending.length > 0) {
    const value = pending.pop()

    // A number too large to hold is read as infinity.
    if (typeof value === 'number' && !Number.isFinite(value)) {
      return refuse('non_finite_number')
    }

    if (value !== null && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        if (FORBIDDEN_KEYS.has(key) && !columns.has(value)) {
          return refuse('forbidden_key', { key })
        }

        pending.push(item)
      }
    }
  }

  return undefined
}

function refuse(
  code: Refusal['code'],
  params?: Refusal['params'],
): { refusal: Refusal } {
  return { refusal: { code, ...(params ? { params } : {}) } }
}

export function isRealDate(value: string): boolean {
  const time = Date.parse(value)

  // Date.parse rolls 30 February over to March.
  return (
    !Number.isNaN(time) &&
    new Date(time).toISOString().slice(0, 19) === value.slice(0, 19)
  )
}
