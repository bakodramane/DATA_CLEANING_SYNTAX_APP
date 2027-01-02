// CI must run the versions that the app says were run.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { VERIFICATION } from '../../src/renderers/verification'

const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
const pins = JSON.parse(readFileSync('tests/exec/r-packages.json', 'utf8')) as {
  R: string
  packages: Record<string, string>
}

describe('continuous integration', () => {
  it('installs the recorded R, Python and PSPP versions', () => {
    expect(workflow).toContain(`r-base-core=${pins.R}-`)
    for (const [name, version] of Object.entries(pins.packages)) {
      expect(workflow).toContain(`r-cran-${name}=${version}-`)
      expect(VERIFICATION.r.version).toContain(`${name} ${version}`)
    }
    const python = VERIFICATION.python.version!.match(/Python ([\d.]+)/)![1]
    expect(workflow).toContain(`python-version: '${python}'`)
    expect(workflow).toContain('-r tests/exec/requirements.txt')
    const pspp = VERIFICATION.spss18.version!.split(' ').at(-1)
    expect(workflow).toContain(`pspp=${pspp}-`)
    expect(workflow).toContain("REQUIRE_PSPP: '1'")
  })

  it('runs every check, with read access only', () => {
    for (const command of [
      'npm run format',
      'npm run lint',
      'npm test',
      'npm run build',
      'npm run test:production:browser',
      'npm run test:offline',
      'npm run test:exec',
    ]) {
      expect(workflow).toContain(`run: ${command}\n`)
    }
    expect(workflow).toContain('permissions:\n  contents: read\n')
    expect(workflow).not.toContain('continue-on-error')
  })
})
