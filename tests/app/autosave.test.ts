import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { emptyManualVariableForm } from '../../src/app/state/manualEntry'
import {
  createAutosave,
  keptCsv,
  prunableKeys,
  readAutosave,
  storageProblem,
  type Autosave,
} from '../../src/app/state/autosave/record'
import { options, outputs, sampleProject, savedText } from './projectFixture'

const DAY = 24 * 60 * 60 * 1000
const now = Date.parse('2027-03-01T12:00:00.000Z')

const record = (patch: Partial<Autosave> = {}): Autosave => ({
  ...createAutosave({
    key: 'k1',
    updatedAt: '2027-03-01T11:00:00.000Z',
    surveyName: 'Enquête',
    revision: 3,
    step: 'rules',
    csvText: 'variable_name\nage',
    manual: { values: { ...emptyManualVariableForm, name: 'vis' } },
    file: savedText(),
  }),
  ...patch,
})

describe('a stored copy', () => {
  it('gives back the project and what is needed to resume', () => {
    const read = readAutosave(record(), options)

    expect(read.ok).toBe(true)

    if (read.ok) {
      expect(outputs(read.project).plan).toEqual(outputs(sampleProject()).plan)
      expect(read.record.step).toBe('rules')
      expect(read.record.manual.values.name).toBe('vis')
    }
  })

  it.each([
    ['not a record', 'text', 'unreadable'],
    ['an unknown step', record({ step: 'nowhere' as never }), 'unreadable'],
    [
      'a form with a number',
      record({ manual: { values: { name: 1 } as never } }),
      'unreadable',
    ],
    ['a damaged project', record({ file: '{"format":' }), 'not_json'],
    [
      'a tampered project',
      record({
        file: savedText().replace(
          /"nextVariableNumber": \d+/,
          '"nextVariableNumber": 1',
        ),
      }),
      'inconsistent_ids',
    ],
    [
      'a newer version',
      record({
        file: savedText().replace('"schemaVersion": 2', '"schemaVersion": 3'),
      }),
      'newer_version',
    ],
    [
      'a plan in place of a project',
      record({ file: JSON.stringify(outputs(sampleProject()).plan) }),
      'unreadable',
    ],
  ])('is refused when it holds %s', (_name, raw, code) => {
    const read = readAutosave(raw, options)

    expect(read.ok ? 'opened' : read.reasons[0].code).toBe(code)
  })
})

describe('old copies', () => {
  const aged = (key: string, days: number) =>
    record({ key, updatedAt: new Date(now - days * DAY).toISOString() })

  it('are dropped after 30 days, and beyond the five newest', () => {
    const records = [
      aged('old', 31),
      ...[1, 2, 3, 4, 5, 6].map((days) => aged(`d${days}`, days)),
    ]

    expect(prunableKeys(records, new Set(), now).sort()).toEqual(['d6', 'old'])
  })

  it('are never those of an open tab', () => {
    const records = [aged('open', 90), aged('closed', 90)]

    expect(prunableKeys(records, new Set(['open']), now)).toEqual(['closed'])
  })

  it('are not counted where open tabs cannot be told apart', () => {
    const records = [
      aged('old', 31),
      ...[1, 2, 3, 4, 5, 6].map((days) => aged(`d${days}`, days)),
    ]

    expect(prunableKeys(records, undefined, now)).toEqual(['old'])
  })
})

describe('pasted text', () => {
  it('is kept only when it reads as a dictionary', () => {
    const dictionary = 'variable_name,variable_label\nage,Age'

    expect(keptCsv(dictionary)).toBe(dictionary)
    // Rows of data, and text being typed, are not.
    expect(keptCsv('household_id,age\n1001,34\n1002,51')).toBe('')
    expect(keptCsv('variable_na')).toBe('')
  })
})

it('says why storage failed', () => {
  expect(storageProblem(new DOMException('', 'QuotaExceededError'))).toBe(
    'full',
  )
  expect(storageProblem(new DOMException('', 'SecurityError'))).toBe('blocked')
  expect(storageProblem(new DOMException('', 'InvalidStateError'))).toBe(
    'blocked',
  )
  expect(storageProblem(new Error('x'))).toBe('failed')
})

describe('a stored copy from this and earlier versions', () => {
  it('keeps a half-written comparison rule, and reads a copy without one', () => {
    const comparison = {
      values: { name: 'a', condition: 'age >', reason: '' },
    }
    const read = readAutosave(record({ comparison }), options)

    expect(read.ok && read.record.comparison).toEqual(comparison)
    expect(
      readAutosave(record({ comparison: { values: 1 } as never }), options).ok,
    ).toBe(false)
  })

  it('reads a copy that holds a version 1 project', () => {
    const file = readFileSync(
      'tests/fixtures/project-v1.cleaning-project.json',
      'utf8',
    )
    const read = readAutosave(record({ file }), options)

    expect(read.ok && read.project.decisions.record.key).toEqual([])
    expect(read.ok && read.notices.map(({ code }) => code)).toContain(
      'record_key_needed',
    )
  })
})
