// Reads the names a generated script creates, and the names its header lists.
import { joinSpssLines } from './testUtils'

export type ScriptLanguage = 'spss18' | 'stata14' | 'r' | 'python'

const unquote = (name: string) => name.replaceAll('`', '')

export function headerNames(script: string): string[] {
  return [...script.matchAll(/^(?:#|\*) - `?([A-Za-z0-9_]+)`?: /gm)].map(
    (match) => match[1],
  )
}

export function createdNames(
  language: ScriptLanguage,
  script: string,
  planVariables: string[],
): string[] {
  const names = new Set<string>()
  let inMutate = false

  // SPSS commands are wrapped over several lines.
  const lines = language === 'spss18' ? joinSpssLines(script) : script

  for (const line of lines.split('\n')) {
    if (/^\s*(#|\*)/.test(line)) {
      continue
    }

    const add = (pattern: RegExp) => {
      const match = pattern.exec(line)
      match?.slice(1).forEach((name) => names.add(unquote(name)))
    }

    if (language === 'spss18') {
      add(/^NUMERIC (\w+) /)
      add(/^COMPUTE (\w+) =/)
      if (line.startsWith('AGGREGATE ')) {
        for (const match of line.matchAll(/ \/(\w+)=(?:MAX|NU)\(/g)) {
          names.add(match[1])
        }
      }
      add(/\/FIRST=(\w+) \/LAST=(\w+)\./)
    } else if (language === 'stata14') {
      add(/^generate (?:byte|double) `?(\w+)'? =/)
      add(/^scalar (\w+) =/)
      const temporary = /^tempvar (.+)$/.exec(line)
      temporary?.[1].split(' ').forEach((name) => names.add(name))
      add(/^local (\w+) "/)
      add(/^label define (\w+) /)
      add(/ generate\((\w+)\)/)
    } else if (language === 'r') {
      add(/^(`[^`]+`|\w+) <- /)
      if (inMutate) {
        add(/^ {4}(`[^`]+`|\w+) = /)
      }
      inMutate = /mutate\($/.test(line) || (inMutate && !/^ {2}\)/.test(line))
    } else {
      add(/^def (\w+)\(/)
      add(/^(\w+) = /)
      add(/^data\["(\w+)"\] = /)
    }
  }

  return [...names].filter(
    (name) => name !== 'data' && !planVariables.includes(name),
  )
}
