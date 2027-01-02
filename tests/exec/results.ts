// Runs the results script, and the cleaning script on the same records, so that
// the flags of both can be compared record by record.
import { execFile } from 'node:child_process'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { expect } from 'vitest'
import Ajv2020 from 'ajv/dist/2020'
import schema from '../../docs/schemas/results-v1.schema.json'
import type { CleaningPlan, LanguageCode } from '../../src/core'
import { renderRResultsScript, renderRScript } from '../../src/renderers/r'
import { parseFlags, type Row } from './harness'
import { RSCRIPT, UTF8_ENV } from './tools'

const execFileAsync = promisify(execFile)
const validate = new Ajv2020({ allowUnionTypes: true, strict: false }).compile(
  schema,
)

export interface ResultCheck {
  stepId: string
  variables: string[]
  measure: string
  status: string
  reason?: string
  eligible?: number
  flagged?: number
  notApplicable?: number
  missingInformation?: number
}

export interface ResultsFile {
  format: string
  projectId: string
  planRevision: number | null
  contentFingerprint: string | null
  checksFingerprint: string | null
  runId: string
  dataset: { rows: number; columns: number; variableNamesHash: string }
  checks: ResultCheck[]
}

export interface ResultsRun {
  file?: ResultsFile
  text: string
  /** Names of the files the run left in its working directory. */
  left: string[]
  /** What the scripts said on screen. */
  output: string
  error?: string
  /** The flags each check counted, by flag name. */
  flags: Record<string, Array<number | null>>
  /** The flags of the cleaning script, by name. */
  cleaning: Record<string, Array<number | null>>
}

export interface ResultsOptions {
  language?: LanguageCode
  /** R code that changes `data` after it is read, before the scripts run. */
  prepare?: string
  /** Changes the script, to make one check fail. */
  edit?: (script: string) => string
  locale?: string
  cleaning?: boolean
  /** Synthetic records given as R code instead of rows. */
  dataCode?: string
}

// Test-only: keeps the flags of each check, which the script does not write.
const CAPTURE = '  value <- result$value\n'
function capturing(script: string) {
  expect(script.split(CAPTURE)).toHaveLength(2)
  return script.replace(
    CAPTURE,
    `${CAPTURE}  .GlobalEnv$captured[[flag]] <- value$flags\n`,
  )
}

// Read with a stated encoding, a UTF-8 file is cut short in the C locale.
const driver = (prepare: string, dataCode?: string, cleaning = true) => `
args <- commandArgs(trailingOnly = TRUE)
captured <- list()
run_script <- function(path) {
  if (l10n_info()[["UTF-8"]]) source(path, encoding = "UTF-8") else source(path)
}
data <- ${dataCode ?? 'read.csv(args[2], na.strings = c("", "NA"), check.names = FALSE, encoding = "UTF-8")'}
${prepare}
save_flags <- function(flags, path) {
  if (length(flags) > 0) {
    write.csv(as.data.frame(flags, check.names = FALSE), path, row.names = FALSE, na = "")
  } else {
    file.create(path)
  }
}
original <- data
set.seed(1)
seed <- .Random.seed
before <- list(options(), getwd(), ls(all.names = TRUE))
run_script(args[1])
stopifnot(
  identical(data, original),
  identical(seed, .Random.seed),
  identical(options()[names(before[[1]])], before[[1]]),
  identical(getwd(), before[[2]]),
  identical(setdiff(ls(all.names = TRUE), c(before[[3]], "before")), character(0))
)
save_flags(captured, args[4])
${
  cleaning
    ? `suppressMessages(run_script(args[3]))
save_flags(as.data.frame(data)[grep("^flag_", names(data))], args[5])`
    : ''
}
`

function toCsv(rows: Row[]) {
  const names = Object.keys(rows[0])
  const cell = (value: Row[string] | string) =>
    value === null
      ? ''
      : typeof value === 'number'
        ? String(value)
        : `"${value.replaceAll('"', '""')}"`

  return [
    names.map(cell).join(','),
    ...rows.map((row) => names.map((name) => cell(row[name])).join(',')),
    '',
  ].join('\n')
}

export async function runResults(
  plan: CleaningPlan,
  rows: Row[],
  options: ResultsOptions = {},
): Promise<ResultsRun> {
  const root = await mkdtemp(join(tmpdir(), 'results-exec-'))
  const work = await mkdtemp(join(root, 'work-'))
  const path = (name: string) => join(root, name)

  try {
    const language = options.language ?? 'en'
    const script = renderRResultsScript(plan, { language }).content
    const edited = options.edit ? options.edit(script) : script

    await writeFile(path('results.R'), capturing(edited))
    await writeFile(path('clean.R'), renderRScript(plan, { language }).content)
    await writeFile(path('data.csv'), rows.length > 0 ? toCsv(rows) : '')
    await writeFile(
      path('driver.R'),
      driver(options.prepare ?? '', options.dataCode, options.cleaning),
    )

    let output = ''
    let error: string | undefined

    try {
      const result = await execFileAsync(
        RSCRIPT,
        [
          path('driver.R'),
          path('results.R'),
          path('data.csv'),
          path('clean.R'),
          path('captured.csv'),
          path('cleaned.csv'),
        ],
        {
          cwd: work,
          env: options.locale
            ? { ...process.env, LC_ALL: options.locale }
            : UTF8_ENV,
          maxBuffer: 32 * 1024 * 1024,
        },
      )
      output = `${result.stdout}\n${result.stderr}`
    } catch (failure) {
      const { stderr } = failure as { stderr?: string }
      error = stderr || String(failure)
    }

    const left = await readdir(work)
    const name = left.find((file) => file.endsWith('.json'))
    const bytes = name ? await readFile(join(work, name)) : Buffer.from('')
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    const file = name ? (JSON.parse(text) as ResultsFile) : undefined
    const flags = async (csv: string) =>
      parseFlags(await readFile(path(csv), 'utf8').catch(() => ''))

    if (file) {
      validate(file)
      expect(validate.errors ?? []).toEqual([])
      expect(name).toContain(file.runId)
    }

    return {
      file,
      text,
      left,
      output,
      error,
      flags: await flags('captured.csv'),
      cleaning: await flags('cleaned.csv'),
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

/** Every check ran or has its reason, and each flag matches the cleaning script. */
export function expectSameFlags(run: ResultsRun) {
  expect(run.error).toBeUndefined()

  for (const [name, values] of Object.entries(run.flags)) {
    expect(values, name).toEqual(run.cleaning[name])
  }

  for (const check of run.file!.checks) {
    expect(check.status, JSON.stringify(check)).not.toBe('failed')

    if (check.status === 'completed') {
      expect(
        check.eligible! + check.notApplicable! + check.missingInformation!,
      ).toBe(run.file!.dataset.rows)
      expect(check.flagged).toBeLessThanOrEqual(check.eligible!)
    }
  }
}
