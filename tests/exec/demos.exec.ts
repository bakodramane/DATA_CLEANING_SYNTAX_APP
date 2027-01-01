import { describe, expect, it } from 'vitest'
import { importCsvDictionaryText } from '../../src/app/state/appState'
import { officialStatisticsDemoDictionaries } from '../../src/core'
import { methodologyPresetDefinitions } from '../../src/rules'
import { expectedDifferences, expectedFailures } from './expected-failures'
import {
  buildPlan,
  EXEC_LANGUAGES,
  runScript,
  type ExecLanguage,
  type RunResult,
} from './harness'
import { syntheticRows } from './synthetic'

const cases = officialStatisticsDemoDictionaries.flatMap((dictionary) =>
  methodologyPresetDefinitions.map(({ id: preset }) => ({
    dictionary,
    preset,
  })),
)

function findExpected(
  dictionary: string,
  preset: string,
  language: ExecLanguage,
) {
  return expectedFailures.find(
    (entry) =>
      entry.dictionary === dictionary &&
      entry.presets.includes(preset) &&
      entry.language === language,
  )
}

describe.each(cases)('$dictionary.id, $preset', ({ dictionary, preset }) => {
  const results = new Map<ExecLanguage, Promise<RunResult>>()
  const run = (language: ExecLanguage) => {
    const result =
      results.get(language) ??
      runScript(language, {
        plan: buildPlan(dictionary.csv, preset),
        rows: syntheticRows(importCsvDictionaryText(dictionary.csv).variables),
      })
    results.set(language, result)
    return result
  }

  it.each(EXEC_LANGUAGES)('%s script', async (language) => {
    const expected = findExpected(dictionary.id, preset, language)
    const result = await run(language)
    const error = result.ok ? '' : result.error

    if (!expected) {
      expect(error).toBe('')
      return
    }

    // Passing, or failing for another reason, means the entry is out of date.
    expect(
      error,
      `expected to fail with ${expected.fault}; remove or update the entry in expected-failures.ts`,
    ).toMatch(expected.error)
  })

  it('R and Python give the same flags', async () => {
    const [r, python] = await Promise.all(EXEC_LANGUAGES.map(run))

    if (!r.ok || !python.ok) {
      expect.fail('both scripts must run to be compared')
    }

    // Missingness indicators are outside the flag rule, and R creates them
    // only on request (docs/semantics.md, 3.7).
    const names = (flags: Record<string, unknown>) =>
      Object.keys(flags)
        .filter((name) => name.startsWith('flag_'))
        .sort()
    expect(names(python.flags)).toEqual(names(r.flags))

    const differing = names(r.flags).filter(
      (name) =>
        JSON.stringify(r.flags[name]) !== JSON.stringify(python.flags[name]),
    )
    const listed = expectedDifferences
      .filter(
        (entry) =>
          entry.dictionary === dictionary.id && entry.presets.includes(preset),
      )
      .flatMap((entry) => entry.flags)

    expect(differing).toEqual([...listed].sort())

    for (const name of differing) {
      r.flags[name].forEach((value, record) => {
        if (value !== python.flags[name][record]) {
          expect(value, `${name}, record ${record + 1}`).toBeNull()
        }
      })
    }
  })
})

it('every expected failure names an existing case', () => {
  const keys = expectedFailures.flatMap((entry) =>
    entry.presets.map(
      (preset) => `${entry.dictionary} ${preset} ${entry.language}`,
    ),
  )
  const known = cases.flatMap(({ dictionary, preset }) =>
    EXEC_LANGUAGES.map((language) => `${dictionary.id} ${preset} ${language}`),
  )

  expect(keys.filter((key) => !known.includes(key))).toEqual([])
  expect(new Set(keys).size).toBe(keys.length)
})
