// Runs the generated SPSS syntax in GNU PSPP. PSPP is not SPSS: agreement here
// is an early warning only, never evidence about SPSS behaviour.
import { execFile, execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import { parseFlags, type RunResult, type Scenario } from './harness'
import { PSPP, RSCRIPT, UTF8_ENV } from './tools'

const execFileAsync = promisify(execFile)

export const psppInstalled = (() => {
  try {
    execFileSync(PSPP, ['--version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
})()

// GET DATA honours the text qualifier; DATA LIST would keep the quotes.
function inputFiles(scenario: Scenario) {
  const names = Object.keys(scenario.rows[0])
  const isText = names.map((name) =>
    scenario.rows.some((row) => typeof row[name] === 'string'),
  )
  const formats = names.map(
    (name, i) => `${name} ${isText[i] ? 'A40' : 'F12.4'}`,
  )
  const records = scenario.rows.map((row) =>
    names
      .map((name, i) =>
        isText[i]
          ? `"${String(row[name] ?? '').replaceAll('"', '""')}"`
          : String(row[name] ?? ''),
      )
      .join(','),
  )

  return {
    data: `${records.join('\n')}\n`,
    syntax: [
      `GET DATA /TYPE=TXT /FILE='data.csv' /ARRANGEMENT=DELIMITED /DELIMITERS=',' /QUALIFIER='"' /VARIABLES=${formats.join(' ')}.`,
      '',
    ].join('\n'),
  }
}

export type PsppResult = RunResult & {
  /** Variable names in the file after the script. */
  columns?: string[]
}

export async function runPspp(scenario: Scenario): Promise<PsppResult> {
  const directory = await mkdtemp(join(tmpdir(), 'cleaning-pspp-'))

  try {
    const script = renderScriptsForPlan(scenario.plan, ['spss18']).spss18!
    const path = join(directory, 'script.sps')
    const input = inputFiles(scenario)
    await writeFile(join(directory, 'data.csv'), input.data)
    await writeFile(
      path,
      `${input.syntax}${script.content}\nSAVE TRANSLATE /OUTFILE='out.csv' /TYPE=CSV /FIELDNAMES /REPLACE.\n${scenario.rProbe ? "SAVE OUTFILE='out.sav'.\n" : ''}`,
    )

    let output: string

    try {
      const result = await execFileAsync(PSPP, ['-O', 'format=txt', path], {
        cwd: directory,
        env: UTF8_ENV,
        maxBuffer: 32 * 1024 * 1024,
      })
      output = result.stdout
    } catch (error) {
      const { stdout, stderr } = error as { stdout?: string; stderr?: string }
      return { ok: false, error: `${stdout}\n${stderr}` }
    }

    if (/\b(error|warning):/i.test(output)) {
      return { ok: false, error: output }
    }

    const csv = await readFile(join(directory, 'out.csv'), 'utf8')
    const columns = csv.split('\n')[0].trim().split(',')
    const flags = parseFlags(csv, (name) => /^(flag|missing)_/.test(name))

    // PSPP's saved file is read back with R, to see the labels as it holds them.
    if (scenario.rProbe) {
      const probe = await execFileAsync(
        RSCRIPT,
        ['-e', `data <- haven::read_sav('out.sav')\n${scenario.rProbe}`],
        { cwd: directory, env: UTF8_ENV },
      )
      output = `${output}\n${probe.stdout}`
    }

    return { ok: true, flags, counts: {}, output, columns }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
