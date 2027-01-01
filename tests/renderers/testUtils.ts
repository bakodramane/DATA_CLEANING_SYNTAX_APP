import { readFileSync } from 'node:fs'
import { expect } from 'vitest'

export function readGoldenFragments(goldenPath: string): string[] {
  return readFileSync(goldenPath, 'utf8')
    .split('\n---\n')
    .map((fragment) => fragment.trim())
    .filter(Boolean)
}

export function expectGoldenFragments(content: string, fragments: string[]) {
  fragments.forEach((fragment) => {
    expect(content).toContain(fragment)
  })
}

/** Undoes SPSS line wrapping: one line for each command and comment. */
export function joinSpssLines(content: string): string {
  return content.replace(/\.?\n\* (?=[a-zà-ÿ])/g, ' ').replace(/\n {2}/g, ' ')
}
