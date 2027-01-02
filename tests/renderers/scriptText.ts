// Splits a generated script into the code, the strings and the comments, as
// each language reads them, to show where text from a dictionary ends up.
import type { TargetLanguage } from '../../src/core'

export interface ScriptText {
  /** Everything that is neither inside a string nor in a comment. */
  code: string
  strings: string[]
  comments: string[]
  /** Strings that do not end on their line, and block comments. */
  problems: string[]
}

export function splitScript(
  language: TargetLanguage,
  content: string,
): ScriptText {
  const result: ScriptText = {
    code: '',
    strings: [],
    comments: [],
    problems: [],
  }

  content.split('\n').forEach((line, number) => {
    const problem = (what: string) =>
      result.problems.push(`line ${number + 1}: ${what}: ${line}`)

    if (
      (language === 'spss18' || language === 'stata14') &&
      /^\s*\*/.test(line)
    ) {
      result.comments.push(line)
      return
    }

    for (let at = 0; at < line.length; at += 1) {
      const character = line[at]
      const rest = line.slice(at)
      const comment =
        language === 'r' || language === 'python'
          ? character === '#'
          : language === 'stata14' &&
            rest.startsWith('//') &&
            /(^|\s)$/.test(line.slice(0, at))

      if (comment) {
        result.comments.push(rest)
        break
      }

      if (language === 'stata14' && rest.startsWith('/*')) {
        problem('block comment')
      }

      let end: number | undefined

      if (language === 'stata14' && rest.startsWith('`"')) {
        end = compoundEnd(line, at)
      } else if (
        character === '"' ||
        (character === "'" && language !== 'stata14') ||
        (character === '`' && language === 'r')
      ) {
        end = quoteEnd(language, line, at)
      } else {
        result.code += character
        continue
      }

      if (end === undefined) {
        problem('unterminated string')
        result.code += rest
        break
      }

      result.strings.push(line.slice(at, end + 1))
      at = end
    }

    result.code += '\n'
  })

  return result
}

function quoteEnd(
  language: TargetLanguage,
  line: string,
  start: number,
): number | undefined {
  const quote = line[start]

  for (let at = start + 1; at < line.length; at += 1) {
    if (line[at] === '\\' && (language === 'r' || language === 'python')) {
      at += 1
    } else if (line[at] === quote) {
      // SPSS writes a quote inside a string twice.
      if (language !== 'spss18' || line[at + 1] !== quote) {
        return at
      }

      at += 1
    }
  }

  return undefined
}

// Stata's compound quotes nest.
function compoundEnd(line: string, start: number): number | undefined {
  let depth = 0

  for (let at = start; at < line.length - 1; at += 1) {
    const pair = line.slice(at, at + 2)

    if (pair === '`"') {
      depth += 1
      at += 1
    } else if (pair === '"\'') {
      depth -= 1
      at += 1

      if (depth === 0) {
        return at
      }
    }
  }

  return undefined
}
