import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Names the source a build was made from: package version, commit and commit
 * date. The build time is left out, so one commit always builds the same text.
 */
export function readBuildId(root: string): string {
  const { version } = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8'),
  ) as { version: string }
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()

  try {
    // A copy inside another repository must not take that repository's commit.
    if (
      realpathSync(git('rev-parse', '--show-toplevel')) !== realpathSync(root)
    ) {
      return `${version} (unknown)`
    }

    // Cut here: the length git chooses for itself differs between clones.
    const commit = git('rev-parse', 'HEAD').slice(0, 7)
    const date = git('log', '-1', '--format=%cs')
    const modified = git('status', '--porcelain') ? '+modified' : ''

    return `${version} (${commit}${modified}, ${date})`
  } catch {
    return `${version} (unknown)`
  }
}
