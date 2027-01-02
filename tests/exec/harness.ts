import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDefaultSelectedRuleIds,
  createInitialProjectMetadata,
  importCsvDictionaryText,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import {
  createDecisionState,
  importVariables,
  saveConsistencyRule,
  setKeyVariable,
} from '../../src/app/state/decisions'
import { recordChecks } from '../../src/app/state/recordChecks'
import type { CleaningPlan } from '../../src/core'
import type { MethodologyPresetId } from '../../src/rules'
import { PYTHON, RSCRIPT, UTF8_ENV } from './tools'

const execFileAsync = promisify(execFile)

export type ExecLanguage = 'r' | 'python'
export const EXEC_LANGUAGES: ExecLanguage[] = ['r', 'python']

export type Row = Record<string, number | string | null>

export interface Scenario {
  /** Plan to render; build one with `buildPlan` to follow the wizard. */
  plan: CleaningPlan
  /** Synthetic input records, one object per record. */
  rows: Row[]
  /**
   * R code run after the generated script, for assertions that are not flags.
   * `data` and `original_data` are available. Read the result from `output`.
   */
  rProbe?: string
  /** The same for Python, run in the script's own namespace. */
  pyProbe?: string
}

export type RunResult =
  | {
      ok: true
      /** flag_* and missing_* columns, one value per record, in input order. */
      flags: Record<string, Array<number | null>>
      counts: Record<string, { one: number; zero: number; missing: number }>
      output: string
    }
  | { ok: false; error: string }

/** The record key and comparison rules, by variable name, as the analyst gives them. */
export interface RecordInput {
  key?: string[]
  rules?: Array<{ name: string; condition: string; reason: string }>
}

/** The same calls the wizard makes, with the preset's default rule selection. */
export function buildPlan(
  dictionaryCsv: string,
  preset: MethodologyPresetId = 'basic_validation',
  record: RecordInput = {},
): CleaningPlan {
  const project = {
    ...createInitialProjectMetadata(),
    surveyName: 'Synthetic execution test',
    methodologyPreset: preset,
  }
  const { variables } = importCsvDictionaryText(dictionaryCsv, 'synthetic')
  const context = buildRuleEngineContext(project)
  let state = importVariables(createDecisionState(), variables)

  for (const name of record.key ?? []) {
    const entry = state.variables.find((item) => item.variable.name === name)

    if (!entry) {
      throw new Error(`No variable ${name} for the key.`)
    }

    state = setKeyVariable(state, entry.id, true)
  }

  for (const rule of record.rules ?? []) {
    const saved = saveConsistencyRule(state, rule)

    if (saved.problems.length > 0) {
      throw new Error(JSON.stringify(saved.problems))
    }

    state = saved.state
  }

  return createCleaningPlanFromSelectedRules(
    project,
    variables,
    createDefaultSelectedRuleIds(variables, context),
    context,
    undefined,
    recordChecks(state),
  )
}

// The generated script expects a data frame named `data`. These drivers create
// it, run the script file unchanged, and save the flag columns.
const R_DRIVER = `
args <- commandArgs(trailingOnly = TRUE)
data <- read.csv(args[2], na.strings = c("", "NA"), check.names = FALSE)
original_data <- data
source(args[1])
flags <- as.data.frame(data)[grep("^(flag|missing)_", names(data))]
if (ncol(flags) > 0) {
  write.csv(flags, args[3], row.names = FALSE, na = "")
} else {
  file.create(args[3])
}
`

const PYTHON_DRIVER = `
import sys
import pandas as pd

script, source, target = sys.argv[1:4]
scope = {"data": pd.read_csv(source), "__name__": "__main__"}
with open(script, encoding="utf-8") as handle:
    exec(compile(handle.read(), script, "exec"), scope)
if len(sys.argv) > 4:
    with open(sys.argv[4], encoding="utf-8") as handle:
        exec(handle.read(), scope)
data = scope["data"]
columns = [c for c in data.columns if c.startswith(("flag_", "missing_"))]
if columns:
    data[columns].to_csv(target, index=False)
else:
    open(target, "w").close()
`

function toCsv(rows: Row[]): string {
  const names = Object.keys(rows[0])
  const cell = (value: Row[string]) =>
    value === null
      ? ''
      : typeof value === 'number'
        ? String(value)
        : `"${value.replaceAll('"', '""')}"`

  return [
    names.join(','),
    ...rows.map((row) => names.map((name) => cell(row[name])).join(',')),
    '',
  ].join('\n')
}

export function parseFlags(
  text: string,
  wanted: (name: string) => boolean = () => true,
): Record<string, Array<number | null>> {
  const lines = text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n')

  if (!lines[0]) {
    return {}
  }

  const unquote = (value: string) => value.replace(/^"|"$/g, '')
  const names = lines[0].split(',').map(unquote)

  return Object.fromEntries(
    names.flatMap((name, column) => {
      if (!wanted(name)) {
        return []
      }

      const values = lines.slice(1).map((line) => {
        const value = unquote(line.split(',')[column].trim()).trim()

        if (value === '' || value === 'NA') {
          return null
        }

        const number = Number(value)

        if (Number.isNaN(number)) {
          throw new Error(`Flag ${name} holds a non-numeric value: ${value}`)
        }

        return number
      })

      return [[name, values]]
    }),
  )
}

function countFlags(flags: Record<string, Array<number | null>>) {
  return Object.fromEntries(
    Object.entries(flags).map(([name, values]) => [
      name,
      {
        one: values.filter((value) => value === 1).length,
        zero: values.filter((value) => value === 0).length,
        missing: values.filter((value) => value === null).length,
      },
    ]),
  )
}

export async function runScript(
  language: ExecLanguage,
  scenario: Scenario,
): Promise<RunResult> {
  const directory = await mkdtemp(join(tmpdir(), 'cleaning-exec-'))

  try {
    const script = renderScriptsForPlan(scenario.plan, [language])[language]!
    const scriptPath = join(
      directory,
      language === 'r' ? 'script.R' : 'script.py',
    )
    const dataPath = join(directory, 'data.csv')
    const flagPath = join(directory, 'flags.csv')
    const driverPath = join(
      directory,
      language === 'r' ? 'driver.R' : 'driver.py',
    )

    await writeFile(scriptPath, script.content)
    await writeFile(dataPath, toCsv(scenario.rows))
    await writeFile(
      driverPath,
      language === 'r'
        ? `${R_DRIVER}${scenario.rProbe ?? ''}\n`
        : PYTHON_DRIVER,
    )

    const probePath = join(directory, 'probe.py')
    const probe = language === 'python' ? scenario.pyProbe : undefined

    if (probe) {
      await writeFile(probePath, probe)
    }

    let stdout: string

    try {
      const result = await execFileAsync(
        language === 'r' ? RSCRIPT : PYTHON,
        [
          driverPath,
          scriptPath,
          dataPath,
          flagPath,
          ...(probe ? [probePath] : []),
        ],
        { cwd: directory, env: UTF8_ENV, maxBuffer: 32 * 1024 * 1024 },
      )
      // R writes message() to the error stream.
      stdout = `${result.stdout}\n${result.stderr}`
    } catch (error) {
      const { stderr } = error as { stderr?: string }
      return { ok: false, error: stderr || String(error) }
    }

    const flags = parseFlags(await readFile(flagPath, 'utf8'))

    return { ok: true, flags, counts: countFlags(flags), output: stdout }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

export async function runScenario(
  scenario: Scenario,
): Promise<Record<ExecLanguage, RunResult>> {
  const [r, python] = await Promise.all(
    EXEC_LANGUAGES.map((language) => runScript(language, scenario)),
  )

  return { r, python }
}
