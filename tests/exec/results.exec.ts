import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { hostilePlan } from '../renderers/hostilePlan'
import { hostileTextPlan } from '../renderers/hostileTextPlan'
import { buildPlan, type Row } from './harness'
import { expectSameFlags, runResults, type ResultsRun } from './results'
import { syntheticRows } from './synthetic'

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,skip_pattern',
  'plot,Plot,identifier,identifier,,,,',
  'crop,Crop,nominal,analysis,1=Maize; 2=Rice,,,',
  'season,Season,nominal,analysis,1=Main; 2=Second,,,',
  'grows,Grows the crop,binary,analysis,1=Yes; 2=No,,,',
  'area_planted,Area planted (ha),continuous,analysis,,999,0,grows == 1',
  'area_harvested,Area harvested (ha),continuous,analysis,,999,0,grows == 1',
].join('\n')

const record = {
  key: ['crop', 'plot', 'season'],
  rules: [
    {
      name: 'Harvested above planted',
      condition: 'area_harvested > area_planted',
      reason: 'A harvested area cannot exceed the planted area.',
    },
  ],
}

// 100 records: 15 non-growers, 5 with a missing area (one of them unknown), and
// 4 of the other 80 with more harvested than planted.
const rows: Row[] = Array.from({ length: 100 }, (_, index) => {
  const grows = index < 85 ? 1 : 2
  const base = {
    plot: Math.floor(index / 2) + 1,
    crop: 1,
    season: (index % 2) + 1,
    grows,
  }

  if (grows === 2) {
    return { ...base, area_planted: null, area_harvested: null }
  }

  return {
    ...base,
    area_planted: index === 80 ? null : 2,
    area_harvested:
      index === 81 ? 999 : index >= 82 ? null : index < 4 ? 2.5 : 1.5,
  }
})

const plan = () => buildPlan(dictionary, 'basic_validation', record)

describe('the agricultural example', () => {
  it('counts 4 flagged of 80 eligible', async () => {
    const run = await runResults(plan(), rows)
    expectSameFlags(run)

    const rule = run.file!.checks.find(
      ({ stepId }) => stepId === 'step_rule_r1',
    )

    expect(rule).toMatchObject({
      status: 'completed',
      eligible: 80,
      flagged: 4,
      notApplicable: 15,
      missingInformation: 5,
    })
    // A correct skip is a pass of the skip check, so the record is eligible.
    expect(check(run, 'skip', 'area_planted')).toMatchObject({
      eligible: 100,
      flagged: 0,
      notApplicable: 0,
    })
    expect(run.file!.dataset).toMatchObject({ rows: 100, columns: 6 })
    expect(run.left).toEqual([
      expect.stringMatching(/^synthetic-execution-test-results-.*\.json$/),
    ])
    // No value, path or machine detail.
    expect(run.text).not.toMatch(/2\.5|\/tmp|999/)
  })
})

const check = (run: ResultsRun, id: string, variable?: string) =>
  run.file!.checks.find(
    (entry) =>
      entry.stepId.includes(id) &&
      (!variable || entry.variables.includes(variable)),
  )!

const consistency = (run: ResultsRun) => check(run, 'step_rule_r1')

describe('routing and missing information', () => {
  it('counts a record with both reasons once, as missing information', async () => {
    // A non-grower has no planted area, and a grower flag of its own for the
    // harvest: one variable routed past, the other blank for another reason.
    const run = await runResults(
      buildPlan(
        dictionary.replace(
          'continuous,analysis,,999,0,grows == 1\narea_harvested',
          'continuous,analysis,,999,0,\narea_harvested',
        ),
        'basic_validation',
        record,
      ),
      rows,
    )
    expectSameFlags(run)
    // area_planted has no routing condition here: nothing explains its blank.
    expect(consistency(run)).toMatchObject({
      eligible: 80,
      notApplicable: 0,
      missingInformation: 20,
    })
  })

  it('does not call a blank routed past when the routing answer is unknown', async () => {
    const run = await runResults(
      plan(),
      rows.map((row, index) => (index >= 95 ? { ...row, grows: null } : row)),
    )
    expectSameFlags(run)
    expect(consistency(run)).toMatchObject({
      eligible: 80,
      notApplicable: 10,
      missingInformation: 10,
    })
  })
})

describe('statuses', () => {
  it('skips an outlier check with too few values or no spread', async () => {
    const csv = [
      'variable_name,variable_label,data_type,role',
      'id,Id,identifier,identifier',
      'income,Income,continuous,analysis',
    ].join('\n')
    const plan = buildPlan(csv, 'validation_outlier_review')
    const records = (count: number, value: (index: number) => number) =>
      Array.from({ length: count }, (_, index) => ({
        id: index + 1,
        income: value(index),
      }))
    const few = await runResults(
      plan,
      records(19, (index) => index),
    )
    const flat = await runResults(
      plan,
      records(30, () => 5),
    )

    expectSameFlags(few)
    expectSameFlags(flat)
    expect(check(few, 'outlier')).toMatchObject({
      status: 'skipped',
      reason: 'too_few_values',
    })
    expect(check(flat, 'outlier')).toMatchObject({
      status: 'skipped',
      reason: 'no_spread',
    })
  })

  it('skips a check with no eligible record, and every check with no rows', async () => {
    const blank = await runResults(
      plan(),
      rows.map((row) => ({ ...row, area_harvested: null })),
    )
    expect(consistency(blank)).toMatchObject({
      status: 'skipped',
      reason: 'no_eligible_record',
    })

    const none = await runResults(plan(), rows, {
      prepare: 'data <- data[0, ]',
    })
    expect(none.error).toBeUndefined()
    expect(none.file!.dataset.rows).toBe(0)
    expect(new Set(none.file!.checks.map(({ reason }) => reason))).toEqual(
      new Set(['no_rows']),
    )
  })

  it('counts a single row', async () => {
    const run = await runResults(plan(), rows.slice(0, 1))
    expectSameFlags(run)
    expect(consistency(run)).toMatchObject({ eligible: 1, flagged: 1 })
  })

  it('writes a check it cannot run as unavailable, with the reason', async () => {
    const run = await runResults(hostilePlan(), [{ age: 1 }])
    const unavailable = run.file!.checks.filter(
      ({ status }) => status === 'unavailable',
    )

    expect(unavailable.length).toBeGreaterThan(0)
    expect(unavailable.every(({ reason }) => Boolean(reason))).toBe(true)
  })

  it('fails the checks of an absent variable and completes the others', async () => {
    const run = await runResults(plan(), rows, {
      prepare: 'data$area_planted <- NULL',
      cleaning: false,
    })

    expect(consistency(run)).toMatchObject({
      status: 'failed',
      reason: 'variable_not_in_data',
    })
    expect(check(run, 'range', 'area_harvested').status).toBe('completed')
  })

  it.each([
    ['an error', 'stop("value 2.5 at /home/someone")', 'error'],
    ['a warning', 'as.numeric("2.5 hectares")', 'warning'],
  ])('fails only the check that raises %s', async (_, code, reason) => {
    const run = await runResults(plan(), rows, {
      edit: (script) => {
        const start = script.indexOf('"step_rule_r1')
        const at = script.indexOf('code = function() {\n', start)
        expect(start).toBeGreaterThan(0)
        return `${script.slice(0, at)}code = function() {\n      ${code}\n${script.slice(at + 'code = function() {\n'.length)}`
      },
    })

    expect(run.error).toBeUndefined()
    expect(consistency(run)).toMatchObject({ status: 'failed', reason })
    expect(consistency(run).eligible).toBeUndefined()
    expect(
      run.file!.checks.filter(({ status }) => status === 'failed'),
    ).toHaveLength(1)
    // The message is on screen and never in the file.
    expect(run.output).toContain('2.5')
    expect(run.text).not.toMatch(/2\.5|someone|hectares/)
  })

  it('does not run a check on codes it could not declare', async () => {
    const run = await runResults(plan(), rows, {
      prepare: 'data$area_harvested <- as.character(data$area_harvested)',
      cleaning: false,
    })

    expect(run.error).toBeUndefined()
    expect(consistency(run)).toMatchObject({
      status: 'failed',
      reason: 'declaration_failed',
    })
    expect(check(run, 'range', 'area_planted').status).toBe('completed')
  })

  it('does not compare a number held as a factor', async () => {
    const run = await runResults(plan(), rows, {
      prepare: 'data$grows <- factor(data$grows)',
      cleaning: false,
    })

    expect(check(run, 'skip', 'area_planted')).toMatchObject({
      status: 'failed',
      reason: 'type_mismatch',
    })
    // With no usable routing, no blank is called not applicable.
    expect(consistency(run)).toMatchObject({
      notApplicable: 0,
      missingInformation: 20,
    })
  })
})

describe('data as imported', () => {
  it.each([
    ['no data', 'rm(data)', 'No data frame named data'],
    ['a list', 'data <- list(a = 1)', 'not a data frame'],
    [
      'two columns of one name',
      'names(data)[2] <- names(data)[1]',
      'same name',
    ],
    [
      'columns the cleaning script creates',
      'data$flag_record_key_duplicate <- 0L',
      'flag_record_key_duplicate',
    ],
  ])('stops on %s and writes nothing', async (_, prepare, message) => {
    const run = await runResults(plan(), rows, {
      prepare,
      cleaning: false,
      // The driver compares `data` after the script, which stops first.
      edit: (script) => script,
    })

    expect(run.error).toContain(message)
    expect(run.left).toEqual([])
  })

  it.each([
    ['a tibble', 'data <- tibble::as_tibble(data)'],
    ['a grouped tibble', 'data <- dplyr::group_by(data, season)'],
    [
      'haven-labelled columns',
      'data$grows <- haven::labelled(data$grows, c(Yes = 1L, No = 2L))\ndata$area_harvested <- haven::labelled(data$area_harvested, c(Unknown = 999L))',
    ],
    ['a factor column no check compares', 'data$crop <- factor(data$crop)'],
  ])('counts the same on %s', async (_, prepare) => {
    // The cleaning script itself stops on a grouped tibble and on a factor
    // that has value labels, so only the results script runs there.
    const cleaning = !/group_by|factor\(/.test(prepare)
    const run = await runResults(plan(), rows, { prepare, cleaning })

    if (cleaning) {
      expectSameFlags(run)
    }
    expect(consistency(run)).toMatchObject({
      eligible: 80,
      flagged: 4,
      notApplicable: 15,
      missingInformation: 5,
    })
  })

  it('writes large counts as whole numbers', async () => {
    const run = await runResults(plan(), rows, {
      dataCode:
        'read.csv(args[2], na.strings = "")[rep(1:100, 3000), ]; data$plot <- seq_len(nrow(data))',
    })

    expectSameFlags(run)
    expect(run.text).toContain('"rows": 300000,')
    expect(run.text).not.toMatch(/\de\+/)
    expect(consistency(run)).toMatchObject({
      eligible: 240000,
      flagged: 12000,
    })
  })
})

describe('the file', () => {
  const hash = (names: string[]) =>
    `md5:${createHash('md5').update(names.join('\n'), 'utf8').digest('hex')}`

  it('hashes the column names in their order, as documented', async () => {
    const run = await runResults(plan(), rows, {
      prepare: 'data$`région é` <- 1',
    })

    expect(run.file!.dataset.variableNamesHash).toBe(
      hash([...Object.keys(rows[0]), 'région é']),
    )
    expect(run.text).not.toContain('région')
  })

  it.each(['C', 'POSIX'])(
    'is the same in French in the %s locale',
    async (locale) => {
      const run = await runResults(plan(), rows, { language: 'fr', locale })

      expectSameFlags(run)
      expect(consistency(run)).toMatchObject({ eligible: 80, flagged: 4 })
      expect(run.file!.dataset.variableNamesHash).toBe(
        hash(Object.keys(rows[0])),
      )
    },
  )

  // No Latin-1 locale is installed here: the names are given in that encoding.
  it('hashes hostile and Latin-1 column names without writing them', async () => {
    const run = await runResults(plan(), rows, {
      prepare: [
        'latin <- rawToChar(as.raw(c(0x72, 0xe9, 0x67)))',
        'data[[latin]] <- 1',
        'data[["a\\"b`, c\\nstop(1)"]] <- 2',
      ].join('\n'),
    })

    expectSameFlags(run)
    expect(run.file!.dataset.variableNamesHash).toBe(
      hash([...Object.keys(rows[0]), 'rég', 'a"b`, c\nstop(1)']),
    )
    expect(run.text).not.toContain('stop(1)')
  })

  it('holds hostile names and labels only as the plan has them', async () => {
    const plan = hostileTextPlan('a $x `m\' "q" é \\ {{ %s', 'basic_validation')
    plan.id = 'project-a"b\\cé\u2028'
    const run = await runResults(plan, syntheticRows(plan.variables, 40), {
      language: 'fr',
    })

    expectSameFlags(run)
    expect(run.file!.projectId).toBe('a"b\\cé\u2028')
    // ASCII only, so UTF-8 whatever the locale.
    expect(run.text).toMatch(/^[\n -~]*$/)
  })
})
