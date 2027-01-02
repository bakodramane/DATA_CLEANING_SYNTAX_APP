// The importer: what it takes, what it refuses, and when stored results are out
// of date. The file here is built from the plan; tests/exec/import.exec.ts
// imports one that R wrote.
import Ajv2020 from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import resultsSchema from '../../docs/schemas/results-v1.schema.json'
import { contentFingerprint } from '../../src/app/state/project/content'
import {
  translateNotice,
  translateRefusal,
} from '../../src/app/state/project/messages'
import {
  openProject,
  type SavedProject,
} from '../../src/app/state/project/projectFile'
import {
  fitResults,
  readResultsFile,
  resultsTarget,
  scriptLanguage,
  type ResultCheck,
  type ResultsDocument,
} from '../../src/app/state/results/results'
import { plannedResults } from '../../src/renderers/r'
import { options, sampleProject, savedText } from './projectFixture'

const project = sampleProject()
const target = (current: SavedProject = project) =>
  resultsTarget(current, current)
const plan = target().plan!

function results(): ResultsDocument {
  return {
    format: 'data-cleaning-syntax-results',
    schemaVersion: 1,
    projectId: project.projectId,
    planRevision: project.revision,
    contentFingerprint: contentFingerprint(project),
    checksFingerprint: plan.metadata.checksFingerprint!,
    runId: '20270102T101500Z-7f3a',
    runAt: '2027-01-02T10:15:00Z',
    versions: { app: 'test', r: '4.3.3', dplyr: '1.1.4' },
    dataset: {
      rows: 100,
      columns: 8,
      variableNamesHash: `md5:${'0'.repeat(32)}`,
    },
    weighted: false,
    checks: plannedResults(plan).map(
      ({ stepId, variables, measure, unavailable }): ResultCheck => ({
        stepId,
        variables,
        measure,
        ...(unavailable
          ? { status: 'unavailable', reason: unavailable }
          : {
              status: 'completed',
              eligible: 80,
              flagged: 4,
              notApplicable: 15,
              missingInformation: 5,
            }),
      }),
    ),
  }
}

type Loose = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

/** The code an import of the file would end with, or 'taken'. */
function outcome(value: unknown, current = project): string {
  const read = readResultsFile(
    typeof value === 'string' ? value : JSON.stringify(value),
  )

  return 'refusal' in read
    ? read.refusal.code
    : (fitResults(read.document, target(current))?.code ?? 'taken')
}

const completed = () =>
  results().checks.findIndex(({ status }) => status === 'completed')

const changed = (change: (file: Loose) => void) => {
  const file = results() as unknown as Loose
  change(file)
  return outcome(file)
}

const check = (change: (entry: Loose) => void) =>
  changed((file) => change(file.checks[completed()]))

describe('a results file', () => {
  it('is taken when it fits the plan', () => {
    expect(outcome(results())).toBe('taken')
    expect(plan.steps.length).toBeGreaterThan(5)
    const ajv = new Ajv2020({ allowUnionTypes: true, strict: false })
    expect(ajv.validate(resultsSchema, results())).toBe(true)
  })

  it.each([
    ['text that is not JSON', 'not_json', () => outcome('{"format":')],
    ['a list', 'not_results', () => outcome([])],
    ['other JSON', 'not_results', () => outcome({ a: 1 })],
    ['a project file', 'results_is_project', () => outcome(savedText())],
    ['a Cleaning Plan', 'results_is_plan', () => outcome(plan)],
    [
      'a newer format',
      'results_newer',
      () => changed((file) => (file.schemaVersion = 2)),
    ],
    [
      'weighted counts',
      'results_weighted',
      () => changed((file) => (file.weighted = true)),
    ],
    [
      'an unknown field',
      'invalid_structure',
      () => changed((file) => (file.records = [{ age: 1 }])),
    ],
    [
      'an unknown field in a check',
      'invalid_structure',
      () => check((entry) => (entry.values = [1])),
    ],
    [
      'an impossible date',
      'invalid_date',
      () => changed((file) => (file.runAt = '2027-02-30T10:00:00Z')),
    ],
    [
      'no identity',
      'results_no_identity',
      () => changed((file) => (file.checksFingerprint = null)),
    ],
    [
      'another project',
      'results_other_project',
      () => changed((file) => (file.projectId = options.newProjectId)),
    ],
    [
      'another revision',
      'results_other_revision',
      () => changed((file) => (file.checksFingerprint = '0'.repeat(16))),
    ],
    [
      'another content fingerprint',
      'results_other_revision',
      () => changed((file) => (file.contentFingerprint = '0'.repeat(16))),
    ],
    [
      'a check given twice',
      'results_duplicate_check',
      () => changed((file) => file.checks.push(file.checks[0])),
    ],
    [
      'a check of no step',
      'results_unknown_check',
      () =>
        changed((file) =>
          file.checks.push({ ...file.checks[0], stepId: 'step_other' }),
        ),
    ],
    [
      'a check left out',
      'results_missing_check',
      () => changed((file) => file.checks.pop()),
    ],
    [
      'a check that ran called unavailable',
      'results_availability',
      () =>
        changed((file) => {
          const { stepId, variables, measure } = file.checks[completed()]
          file.checks[completed()] = {
            stepId,
            variables,
            measure,
            status: 'unavailable',
            reason: 'not_written',
          }
        }),
    ],
    [
      'a negative count',
      'results_bad_count',
      () => check((entry) => (entry.flagged = -1)),
    ],
    [
      'a count that is not whole',
      'results_bad_count',
      () => check((entry) => (entry.flagged = 1.5)),
    ],
    [
      'a count above a safe integer',
      'results_bad_count',
      () => check((entry) => (entry.eligible = 2 ** 53)),
    ],
    [
      'a count given as text',
      'results_bad_count',
      () => check((entry) => (entry.flagged = '4')),
    ],
    [
      'rows above a safe integer',
      'results_bad_count',
      () => changed((file) => (file.dataset.rows = 2 ** 53)),
    ],
    [
      'counts that do not add up',
      'results_not_adding_up',
      () => check((entry) => (entry.missingInformation = 6)),
    ],
    [
      'more flagged than eligible',
      'results_flagged_above_eligible',
      () => check((entry) => (entry.flagged = 81)),
    ],
    [
      'completed with nothing eligible',
      'results_nothing_eligible',
      () =>
        check((entry) =>
          Object.assign(entry, {
            eligible: 0,
            flagged: 0,
            notApplicable: 95,
          }),
        ),
    ],
    [
      'a completed check without a count',
      'results_counts_missing',
      () => check((entry) => delete entry.flagged),
    ],
    [
      'counts on a check that failed',
      'results_counts_without_completion',
      () =>
        check((entry) =>
          Object.assign(entry, { status: 'failed', reason: 'error' }),
        ),
    ],
    [
      'a reason of another status',
      'results_bad_reason',
      () =>
        changed((file) => {
          const { stepId, variables, measure } = file.checks[completed()]
          file.checks[completed()] = {
            stepId,
            variables,
            measure,
            status: 'skipped',
            reason: 'error',
          }
        }),
    ],
    [
      'a reason on a completed check',
      'results_bad_reason',
      () => check((entry) => (entry.reason = 'error')),
    ],
  ])('with %s is refused as %s', (_name, code, run) => {
    expect(run()).toBe(code)

    for (const language of ['en', 'fr'] as const) {
      const text = translateRefusal(language, { code: code as 'unreadable' })
      expect(text).not.toContain('refusal.')
    }
  })

  it('is refused when too large, deep or not UTF-8', () => {
    expect(outcome(' '.repeat(20 * 1024 * 1024 + 1))).toBe('too_large')
    expect(outcome(`${'['.repeat(40)}${']'.repeat(40)}`)).toBe('too_deep')
    const read = readResultsFile(new Uint8Array([0x7b, 0xff, 0x7d]))
    expect('refusal' in read && read.refusal.code).toBe('bad_encoding')
    expect(outcome('{"__proto__": 1}')).toBe('forbidden_key')
  })

  it('made in the other interface language is taken, and the language known', () => {
    const file = results()
    file.planRevision = 3
    file.contentFingerprint = contentFingerprint({
      ...project,
      language: 'en',
    })

    expect(outcome(file)).toBe('taken')
    expect(scriptLanguage(file, project)).toBe('en')
    expect(scriptLanguage(results(), project)).toBe('fr')
  })

  it('goes out of date with a change of checks, and back when undone', () => {
    const file = results()
    const edited: SavedProject = {
      ...project,
      revision: 8,
      project: {
        ...project.project,
        methodologyPreset: 'basic_validation',
      },
    }
    const undone = { ...project, revision: 9 }
    const translated: SavedProject = { ...undone, language: 'en' }

    expect(outcome(file, edited)).toBe('results_other_revision')
    expect(outcome(file, undone)).toBe('taken')
    expect(outcome(file, translated)).toBe('taken')
  })
})

describe('results in a project file', () => {
  const withResults = (file: unknown) =>
    JSON.stringify({ ...JSON.parse(savedText()), results: file })
  const open = (text: string) => {
    const opened = openProject(text, options)

    if (!opened.ok) {
      throw new Error(JSON.stringify(opened.reasons))
    }

    return opened
  }

  it('are saved, opened again and checked by the same rules', () => {
    const saved = savedText({ ...project, results: results() })

    expect(open(saved).project.results).toEqual(results())
  })

  it('are left out when they are not consistent, and this is said', () => {
    const file = results()
    file.checks[completed()].flagged = 999
    const opened = open(withResults(file))

    expect(opened.project.results).toBeUndefined()
    const notice = opened.notices.find(
      ({ code }) => code === 'results_not_read',
    )!
    for (const language of ['en', 'fr'] as const) {
      expect(translateNotice(language, notice)).toContain(
        translateRefusal(language, {
          code: 'results_flagged_above_eligible',
          params: notice.params,
        }),
      )
    }
  })

  it('are kept when they no longer fit the plan', () => {
    const file = results()
    file.checks.pop()

    expect(open(withResults(file)).project.results).toEqual(file)
  })

  it('may be absent, as in files saved before they existed', () => {
    expect(open(savedText()).project.results).toBeUndefined()
  })
})

// Seeded, so that a failure can be repeated.
function random(seed: number) {
  let state = seed
  return (below: number) => {
    state = (state * 48271) % 2147483647
    return state % below
  }
}

it('refuses or takes consistently every mutated file', () => {
  const pick = random(20270102)
  const base = JSON.stringify(results())
  const odd = [
    -1,
    0,
    1.5,
    2 ** 53,
    1e308,
    null,
    true,
    '4',
    '',
    [],
    {},
    'completed',
    'skipped',
    'error',
    'no_rows',
    'unavailable',
  ]
  const tally = { taken: 0, refused: 0 }

  function mutate(text: string): string {
    if (pick(4) === 0) {
      const at = pick(text.length)
      return (
        text.slice(0, at) +
        ['', '}', '"', '9', ',', '\\'][pick(6)] +
        text.slice(at + pick(3))
      )
    }

    const file = JSON.parse(text) as Loose
    const holders: Loose[] = []
    const visit = (value: unknown) => {
      if (value !== null && typeof value === 'object') {
        holders.push(value as Loose)
        Object.values(value).forEach(visit)
      }
    }
    visit(file)

    for (let change = 0; change <= pick(3); change += 1) {
      const holder = holders[pick(holders.length)]
      const keys = Object.keys(holder)
      const key = keys[pick(keys.length + 1)] ?? 'extra'
      const kind = pick(3)

      if (kind === 0) {
        delete holder[key]
      } else if (kind === 1 && Array.isArray(holder)) {
        holder.push(holder[pick(holder.length)])
      } else {
        holder[key] = odd[pick(odd.length)]
      }
    }

    return JSON.stringify(file)
  }

  const current = target()

  for (let round = 0; round < 1500; round += 1) {
    const text = mutate(base)
    const read = readResultsFile(text)

    if ('refusal' in read) {
      tally.refused += 1
      continue
    }

    if (fitResults(read.document, current)) {
      tally.refused += 1
      continue
    }

    tally.taken += 1
    const { checks, dataset } = read.document
    expect(checks).toHaveLength(results().checks.length)

    for (const entry of checks.filter(({ status }) => status === 'completed')) {
      const { eligible, flagged, notApplicable, missingInformation } =
        entry as Required<ResultCheck>
      expect(eligible + notApplicable + missingInformation, text).toBe(
        dataset.rows,
      )
      expect(flagged >= 0 && flagged <= eligible && eligible > 0, text).toBe(
        true,
      )
    }
  }

  expect(tally.refused).toBeGreaterThan(1000)
  expect(tally.taken).toBeGreaterThan(0)
})
