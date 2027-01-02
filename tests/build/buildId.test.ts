import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readBuildId } from '../../build/buildId'

function git(cwd: string, ...args: string[]) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_AUTHOR_NAME: 'test',
      GIT_AUTHOR_EMAIL: 'test@example.invalid',
      GIT_COMMITTER_NAME: 'test',
      GIT_COMMITTER_EMAIL: 'test@example.invalid',
      GIT_COMMITTER_DATE: '2026-03-04T23:30:00-05:00',
    },
  }).trim()
}

function project() {
  const root = mkdtempSync(join(tmpdir(), 'build-id-'))
  writeFileSync(join(root, 'package.json'), '{"version":"1.2.3"}')
  return root
}

function repository() {
  const root = project()
  git(root, 'init', '--quiet')
  git(root, 'add', '.')
  git(root, 'commit', '--quiet', '-m', 'first')
  writeFileSync(join(root, 'second.txt'), 'second')
  git(root, 'add', '.')
  git(root, 'commit', '--quiet', '-m', 'second')
  return root
}

describe('build identifier', () => {
  it('is the version, the commit and the commit date', () => {
    const root = repository()
    const commit = git(root, 'rev-parse', 'HEAD').slice(0, 7)

    expect(readBuildId(root)).toBe(`1.2.3 (${commit}, 2026-03-04)`)
  })

  it('is the same from a shallow clone', () => {
    const root = repository()
    const clone = mkdtempSync(join(tmpdir(), 'build-id-clone-'))
    git(root, 'clone', '--quiet', '--depth', '1', `file://${root}`, clone)

    expect(git(clone, 'rev-list', '--count', 'HEAD')).toBe('1')
    expect(readBuildId(clone)).toBe(readBuildId(root))
  })

  it('says when the working tree was modified', () => {
    for (const file of ['package.json', 'untracked.txt']) {
      const root = repository()
      writeFileSync(join(root, file), '{"version":"1.2.3" }')

      expect(readBuildId(root)).toMatch(/\([0-9a-f]{7}\+modified, 2026-03-04\)/)
    }
  })

  it('says unknown without git, also inside another repository', () => {
    const outer = repository()
    const inner = join(outer, 'copy')
    execFileSync('mkdir', [inner])
    writeFileSync(join(inner, 'package.json'), '{"version":"1.2.3"}')

    expect(readBuildId(project())).toBe('1.2.3 (unknown)')
    expect(readBuildId(inner)).toBe('1.2.3 (unknown)')
  })

  it('reads the version of this package', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as {
      version: string
    }

    expect(readBuildId(process.cwd()).startsWith(`${version} (`)).toBe(true)
  })
})
