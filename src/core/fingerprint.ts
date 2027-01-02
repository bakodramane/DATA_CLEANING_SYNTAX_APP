// A short, stable name for a piece of content. It tells apart versions that
// differ by accident or by editing; it is not a signature.

/** JSON with sorted keys, so that the order of keys does not matter. */
export function canonicalJson(value: unknown): string {
  return (
    JSON.stringify(value, (_key, item: unknown) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? Object.fromEntries(
            Object.entries(item).sort(([a], [b]) =>
              a < b ? -1 : a > b ? 1 : 0,
            ),
          )
        : item,
    ) ?? 'null'
  )
}

/** Sixteen hexadecimal characters: two independent 32-bit hashes. */
export function fingerprint(value: unknown): string {
  const text = canonicalJson(value)
  let first = 0x811c9dc5
  let second = 0x9747b28c

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    first = Math.imul(first ^ code, 0x01000193)
    second = Math.imul(second ^ code, 0x85ebca6b)
    second ^= second >>> 13
  }

  return [first, second]
    .map((hash) => (hash >>> 0).toString(16).padStart(8, '0'))
    .join('')
}
