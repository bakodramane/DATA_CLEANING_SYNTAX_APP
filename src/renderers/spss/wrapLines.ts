// SPSS v18 truncates syntax lines over 256 bytes when run in batch or production
// mode. Lines are kept well under that.
const LIMIT = 120
const STRING_PIECE = 90

const encoder = new TextEncoder()
const bytes = (text: string) => encoder.encode(text).length

/** Cuts text into pieces of at most `limit` bytes, at spaces where it can. */
function pieces(text: string, limit: number): string[] {
  const result: string[] = []
  let current = ''

  for (const word of text.split(/(?<= )/)) {
    if (current && bytes(current + word) > limit) {
      result.push(current)
      current = ''
    }

    for (const character of word) {
      if (bytes(current + character) > limit) {
        result.push(current)
        current = ''
      }

      current += character
    }
  }

  return current ? [...result, current] : result
}

// Each part is a whole comment: a continuation line that happened to end in a
// period would end the comment and run what follows.
function wrapComment(line: string): string[] {
  const text = line.replace(/^\*\s*/, '')

  return pieces(text, LIMIT - 3).map((piece) => {
    const part = piece.trim()
    return `* ${part}${/[.!?]$/.test(part) ? '' : '.'}`
  })
}

// A string cannot span lines. Labels join pieces with +, PRINT writes one
// record per piece, and expressions use CONCAT().
function splitString(token: string, command: string): string {
  return token.replace(/"((?:[^"]|"")*)"/g, (literal, inner: string) => {
    if (bytes(literal) <= STRING_PIECE) {
      return literal
    }

    const parts = pieces(inner.replaceAll('""', '"'), STRING_PIECE - 10).map(
      (part) => `"${part.replaceAll('"', '""')}"`,
    )

    if (command === 'PRINT') {
      return parts.join(' /')
    }

    return command === 'COMPUTE' || command === 'IF' || command === 'DO'
      ? `CONCAT(${parts.join(', ')})`
      : parts.join(' + ')
  })
}

function wrapCommand(line: string, command: string): string[] {
  const indent = /^\s*/.exec(line)![0]
  // Words are split at spaces outside strings.
  const words = (text: string) =>
    text.match(/(?:"(?:[^"]|"")*"|'(?:[^']|'')*'|[^\s"'])+/g) ?? []
  const lines: string[] = []
  let current = ''

  for (const word of words(line).flatMap((part) =>
    words(splitString(part, command)),
  )) {
    const candidate = current ? `${current} ${word}` : `${indent}${word}`

    if (current && bytes(candidate) > LIMIT) {
      lines.push(current)
      // Continuation lines are indented, as batch mode requires.
      current = `  ${word}`
    } else {
      current = candidate
    }
  }

  return [...lines, current]
}

export function wrapSpssSyntax(content: string): string {
  let command = ''

  return content
    .split('\n')
    .flatMap((line) => {
      command = /^[A-Za-z]+/.exec(line)?.[0].toUpperCase() ?? command

      if (bytes(line) <= LIMIT) {
        return [line]
      }

      return line.startsWith('*')
        ? wrapComment(line)
        : wrapCommand(line, /^\s*PRINT\b/.test(line) ? 'PRINT' : command)
    })
    .join('\n')
}
