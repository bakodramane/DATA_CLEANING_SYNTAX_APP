import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { VERIFICATION } from '../../src/renderers/verification'
import { PSPP } from './tools'
import { PYTHON, RSCRIPT } from './tools'

// Fails the whole run, never skips, when an interpreter or package is absent or
// differs from the pinned version. PSPP is only an early warning: its tests are
// marked as not run without it, unless REQUIRE_PSPP is set, as in CI.

const read = (name: string) =>
  readFileSync(new URL(name, import.meta.url), 'utf8')

function run(command: string, args: string[], name: string): string {
  try {
    return execFileSync(command, args, { encoding: 'utf8' }).trim()
  } catch (error) {
    throw new Error(
      `Execution tests need ${name}, but "${command}" could not be run. See docs/testing-execution.md.\n${String(error)}`,
      { cause: error },
    )
  }
}

function compare(
  name: string,
  pins: Array<[string, string]>,
  found: string,
): string[] {
  const installed = new Map(
    found.split(/\r?\n/).map((line) => line.split(' ') as [string, string]),
  )

  return pins.flatMap(([item, version]) =>
    installed.get(item) === version
      ? []
      : [
          `${name} ${item}: need ${version}, found ${installed.get(item) ?? 'nothing'}`,
        ],
  )
}

export default function setup() {
  const rPins = JSON.parse(read('./r-packages.json')) as {
    R: string
    packages: Record<string, string>
  }
  const pythonPins = read('./requirements.txt')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.split('==') as [string, string])

  const rPackages = Object.keys(rPins.packages)
    .map((name) => `"${name}"`)
    .join(', ')
  const rFound = run(
    RSCRIPT,
    [
      '-e',
      `cat("R", as.character(getRversion()), "\\n"); for (p in c(${rPackages})) cat(p, if (requireNamespace(p, quietly = TRUE)) as.character(packageVersion(p)) else "nothing", "\\n", sep = " ")`,
    ],
    'R',
  ).replace(/ +$/gm, '')
  const pythonFound = run(
    PYTHON,
    [
      '-c',
      [
        'from importlib import metadata',
        `for name in ${JSON.stringify(pythonPins.map(([name]) => name))}:`,
        '    try: print(name, metadata.version(name))',
        "    except metadata.PackageNotFoundError: print(name, 'nothing')",
      ].join('\n'),
    ],
    'Python',
  )

  const problems = [
    ...compare(
      'R',
      [['R', rPins.R], ...Object.entries(rPins.packages)],
      rFound,
    ),
    ...compare('Python', pythonPins, pythonFound),
  ]

  if (process.env.REQUIRE_PSPP) {
    const wanted = VERIFICATION.spss18.version!
    const found = run(PSPP, ['--version'], 'PSPP').split(/\r?\n/)[0]

    if (found.split(' ').at(-1) !== wanted.split(' ').at(-1)) {
      problems.push(`PSPP: need ${wanted}, found ${found}`)
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `Execution tests need the pinned versions (docs/testing-execution.md):\n${problems.join('\n')}`,
    )
  }
}
