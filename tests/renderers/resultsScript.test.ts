import { describe, expect, it } from 'vitest'
import { renderRResultsScript, renderRScript } from '../../src/renderers/r'
import { resultEntries, resultKey } from '../../src/renderers'
import { checksFingerprint } from '../../src/app/state/project/content'
import { hostilePlan } from './hostilePlan'
import {
  createHouseholdGoldenPlan,
  fixedGeneratedAt,
} from './rendererTestFixture'

const render = (language: 'en' | 'fr' = 'en') =>
  renderRResultsScript(createHouseholdGoldenPlan(), {
    language,
    generatedAt: fixedGeneratedAt,
  })

describe('the R results script', () => {
  it.each([
    ['en', 'treat it as confidential', 'The app has not run it'],
    ['fr', 'traitez-le comme confidentiel', 'L’application ne l’a pas'],
  ] as const)('says what it does in %s', (language, secret, notRun) => {
    const { content, coverage } = render(language)

    expect(content).toContain(secret)
    expect(content).toContain(notRun)
    expect(coverage).toEqual(
      renderRScript(createHouseholdGoldenPlan(), { language }).coverage,
    )
  })

  it('holds the lines of the cleaning script for every check', () => {
    const plan = createHouseholdGoldenPlan()
    const cleaning = renderRScript(plan, {
      generatedAt: fixedGeneratedAt,
    }).content
    const results = render().content.replaceAll('\n    ', '\n')
    const flagLines = cleaning
      .split('\n')
      .filter((line) => /^ {4}flag_\w+ = /.test(line))

    expect(flagLines.length).toBeGreaterThan(0)
    for (const line of flagLines) {
      expect(results).toContain(line.trim())
    }
  })

  it.each([
    ['household', createHouseholdGoldenPlan],
    ['hostile', hostilePlan],
  ])('has one entry for each key of the %s plan', (_, createPlan) => {
    const plan = createPlan()
    const keys = resultEntries(plan).map(resultKey)
    const { content } = renderRResultsScript(plan)

    expect(new Set(keys).size).toBe(keys.length)
    expect(
      content.match(/^\.results_(add|check)\((?=\n {2}"|")/gm),
    ).toHaveLength(keys.length)
  })

  it('changes the checks fingerprint for anything but the language', () => {
    const content = {
      project: { surveyName: 'A' },
      decisions: {
        variables: [],
        overrides: {},
        removed: {},
        record: {},
        consistencyRules: [],
      },
    } as unknown as Parameters<typeof checksFingerprint>[0]

    expect(checksFingerprint(content)).toMatch(/^[0-9a-f]{16}$/)
    expect(
      checksFingerprint({
        ...content,
        project: { ...content.project, surveyName: 'B' },
      }),
    ).not.toBe(checksFingerprint(content))
  })
})
