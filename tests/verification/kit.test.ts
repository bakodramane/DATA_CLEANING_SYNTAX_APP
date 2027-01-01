import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildKit, expectedCounts, rows } from './kit'

const folder = join(process.cwd(), 'verification')

describe('the committed SPSS and Stata verification kit', () => {
  const kit = buildKit()

  it.each(Object.keys(kit))('%s is up to date', (name) => {
    if (process.env.UPDATE_VERIFICATION_KIT) {
      mkdirSync(folder, { recursive: true })
      writeFileSync(join(folder, name), kit[name])
    }

    expect(
      readFileSync(join(folder, name), 'utf8'),
      'regenerate: UPDATE_VERIFICATION_KIT=1 npx vitest run tests/verification',
    ).toBe(kit[name])
  })

  it('has a hand-written count for every record of every flag', () => {
    for (const { flag, one, zero, missing } of expectedCounts) {
      expect(one + zero + missing, flag).toBe(rows.length)
    }
  })

  it('needs one path only, and keeps the condition text out of the code', () => {
    const paths = (content: string) =>
      content.match(/^(CD|cd) .*$/gm)?.length ?? 0

    expect(paths(kit['run-spss.sps'])).toBe(1)
    expect(paths(kit['run-stata.do'])).toBe(1)

    for (const name of ['run-spss.sps', 'run-stata.do']) {
      expect(kit[name]).toContain('Ask if respondent is employed')
      expect(
        kit[name]
          .split('\n')
          .filter((line) => !line.startsWith('*'))
          .join('\n'),
      ).not.toContain('Ask if')
    }
  })
})
