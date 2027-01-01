// The verification kit: its hand-written counts against R and Python, and its
// SPSS script in PSPP. PSPP is not SPSS: that run is an early warning only.
// Stata is not run.
import { execFile } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import { buildKitPlan, expectedCounts, rows } from '../verification/kit'
import { EXEC_LANGUAGES, runScript } from './harness'
import { psppInstalled } from './pspp'

describe('verification kit expected counts', () => {
  it.each(EXEC_LANGUAGES)(
    '%s agrees with the hand-written table',
    async (language) => {
      const result = await runScript(language, { plan: buildKitPlan(), rows })

      expect(result.ok ? '' : result.error).toBe('')
      // Every flag the scripts make is in the table, with the same counts.
      expect(result.ok && result.counts).toEqual(
        Object.fromEntries(
          expectedCounts.map(({ flag, one, zero, missing }) => [
            flag,
            { one, zero, missing },
          ]),
        ),
      )
    },
  )
})

it.skipIf(!psppInstalled)(
  'PSPP (not SPSS): the kit script reports PASS',
  async () => {
    const directory = await mkdtemp(join(tmpdir(), 'cleaning-kit-'))

    try {
      const kit = join(process.cwd(), 'verification')
      const script = await readFile(join(kit, 'run-spss.sps'), 'utf8')
      await copyFile(
        join(kit, 'verification.csv'),
        join(directory, 'verification.csv'),
      )
      await writeFile(
        join(directory, 'run.sps'),
        script.replace(/^CD ".*"\.$/m, `CD "${directory}".`),
      )
      const { stdout } = await promisify(execFile)(
        process.env.PSPP ?? 'pspp',
        ['-O', 'format=txt', 'run.sps'],
        { cwd: directory, maxBuffer: 32 * 1024 * 1024 },
      )

      expect(stdout).not.toMatch(/\b(error|warning):/i)
      expect(
        stdout.split('\n').filter((line) => /^\s*FAIL/.test(line)),
      ).toEqual([])
      expect(stdout).toContain(
        `FINAL RESULT: PASS, ${expectedCounts.length} of ${expectedCounts.length} flags`,
      )
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  },
)
