import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createInitialProjectMetadata } from '../../src/app/state/appState'
import { createDecisionState } from '../../src/app/state/decisions'
import { contentFingerprint } from '../../src/app/state/project/content'
import {
  emptyHistory,
  recordHistory,
  translateHistory,
} from '../../src/app/state/project/history'
import {
  NOTICE_CODES,
  NOTICE_GROUPS,
  translateNotice,
} from '../../src/app/state/project/messages'
import { openProject } from '../../src/app/state/project/projectFile'
import { hasWorkAtRisk } from '../../src/app/state/project/session'
import { options, sampleProject } from './projectFixture'

const at = '2027-01-02T10:00:00.000Z'
const later = '2027-01-02T10:00:01.000Z'

describe('work at risk', () => {
  const pristine = {
    language: 'en' as const,
    project: createInitialProjectMetadata(),
    decisions: createDecisionState(),
  }

  it('is nothing for an untouched project, in either language', () => {
    expect(hasWorkAtRisk(pristine, undefined)).toBe(false)
    expect(hasWorkAtRisk({ ...pristine, language: 'fr' }, undefined)).toBe(
      false,
    )
  })

  it('is any unsaved change, project details included', () => {
    const renamed = {
      ...pristine,
      project: { ...pristine.project, notes: 'x' },
    }

    expect(hasWorkAtRisk(renamed, undefined)).toBe(true)
    expect(hasWorkAtRisk(sampleProject(), undefined)).toBe(true)
  })

  it('is nothing just after saving, and something after the next change', () => {
    const saved = sampleProject()
    const mark = contentFingerprint(saved)

    expect(hasWorkAtRisk(saved, mark)).toBe(false)
    expect(hasWorkAtRisk({ ...saved, language: 'en' }, mark)).toBe(true)
    expect(hasWorkAtRisk(pristine, mark)).toBe(true)
  })
})

describe('review history', () => {
  const entry = (code: 'variable_corrected', variable: string, when = at) => ({
    at: when,
    revision: 2,
    code,
    params: { variable },
  })

  it('keeps one entry for a run of the same event', () => {
    let history = recordHistory(
      emptyHistory(),
      entry('variable_corrected', 'a'),
    )
    history = recordHistory(history, {
      ...entry('variable_corrected', 'a', later),
      revision: 3,
    })

    expect(history.entries).toEqual([
      { ...entry('variable_corrected', 'a', later), revision: 3 },
    ])
    history = recordHistory(history, entry('variable_corrected', 'b'))
    expect(history.entries).toHaveLength(2)
  })

  it('keeps one preset entry while the analyst moves between presets', () => {
    let history = emptyHistory()

    for (const preset of ['basic_validation', 'official_statistics_review']) {
      history = recordHistory(history, {
        at,
        revision: 2,
        code: 'preset_changed',
        params: { preset },
      })
    }

    expect(history.entries.map(({ params }) => params?.preset)).toEqual([
      'official_statistics_review',
    ])
  })

  it('is written in the interface language, times included', () => {
    const history = recordHistory(
      recordHistory(emptyHistory(), {
        at,
        revision: 2,
        code: 'preset_changed',
        params: { preset: 'basic_validation' },
      }),
      {
        at,
        revision: 3,
        code: 'metadata_imported',
        params: { source: 'demo', count: 4 },
      },
    )
    const en = translateHistory('en', history).join('\n')
    const fr = translateHistory('fr', history).join('\n')

    expect(en).not.toContain(at)
    expect(en).not.toContain('basic_validation')
    expect(en).toContain('Jan')
    expect(fr).toContain('janv.')
    expect(en).toContain('demo dictionary')
    expect(fr).toContain('dictionnaire de démonstration')
  })
})

it('every notice belongs to one group', () => {
  expect(Object.keys(NOTICE_GROUPS).sort()).toEqual([...NOTICE_CODES].sort())
})

it('does not name an unknown app build with a question mark', () => {
  const result = openProject(
    readFileSync('tests/fixtures/cleaning-plan-v0.9.0.json', 'utf8'),
    options,
  )
  const texts = result.ok
    ? result.notices.map((notice) => translateNotice('en', notice))
    : []

  expect(texts.join('\n')).toContain('does not say which app build')
  expect(texts.join('\n')).not.toContain('?')
})
