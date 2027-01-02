// The stated verification status agrees with the execution tests' pinned
// versions and with the support matrix.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { VERIFICATION } from '../../src/renderers/verification'

const read = (...parts: string[]) =>
  readFileSync(join(process.cwd(), ...parts), 'utf8')

const matrix = read('docs', 'renderer-support-matrix.md')
const row = (target: string) =>
  matrix.split('\n').find((line) => line.startsWith(`| ${target} `))!

describe('verification status', () => {
  it('names the versions the execution tests are pinned to', () => {
    const r = JSON.parse(read('tests', 'exec', 'r-packages.json')) as {
      R: string
      packages: Record<string, string>
    }
    const python = read('tests', 'exec', 'requirements.txt')
      .trim()
      .split('\n')
      .map((line) => line.replace('==', ' '))

    expect(VERIFICATION.r.version).toBe(
      [
        `R ${r.R}`,
        ...Object.entries(r.packages).map(([name, v]) => `${name} ${v}`),
      ].join(', '),
    )
    for (const pin of python) {
      expect(VERIFICATION.python.version).toContain(pin)
    }
  })

  it.each([
    ['R', 'r'],
    ['Python', 'python'],
    ['SPSS v18', 'spss18'],
    ['Stata v14', 'stata14'],
  ] as const)('matches the support matrix for %s', (label, target) => {
    const { status, version, date } = VERIFICATION[target]
    const line = row(label)

    if (status === 'not_run') {
      expect(line).toContain('nothing')
      expect(date).toBeUndefined()
      return
    }

    expect(line).toContain(version)
    expect(line).toContain(date)
  })

  it('does not claim IBM SPSS or Stata without a run', () => {
    expect(VERIFICATION.spss18.status).not.toBe('executed_by_tests')
    expect(VERIFICATION.stata14.status).not.toBe('executed_by_tests')
  })
})
