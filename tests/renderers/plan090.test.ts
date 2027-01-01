// A plan exported by the tool as tagged v0.9.0, kept byte for byte. It has a
// condition written as text and two range steps on one variable.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import {
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type CleaningPlan,
} from '../../src/core'

const plan = JSON.parse(
  readFileSync(
    join(process.cwd(), 'tests', 'fixtures', 'cleaning-plan-v0.9.0.json'),
    'utf8',
  ),
) as CleaningPlan

describe('a plan exported by v0.9.0', () => {
  it('has the old features', () => {
    expect(
      plan.steps.filter(
        (step) =>
          step.type === 'range_check' && step.variables[0] === 'hours_worked',
      ),
    ).toHaveLength(2)
    expect(JSON.stringify(plan)).toContain(
      '"condition": "Ask if respondent is employed"'.replace(': ', ':'),
    )
  })

  it('still validates, with a note for the text condition', () => {
    const result = validateCleaningPlan(plan)

    expect(result.errors).toEqual([])
    expect(result.warnings.map(({ code }) => code)).toContain(
      'condition_requires_adaptation',
    )
  })

  it.each(TARGET_LANGUAGES)('renders safely in %s', (language) => {
    const script = renderScriptsForPlan(plan, [language])[language]!
    const code = script.content
      .split('\n')
      .filter((line) => !/^\s*(#|\*)/.test(line))
      .join('\n')

    expect(code).not.toContain('Ask if')
    expect(code).not.toContain('flag_hours_worked_skip')
    // Each of the two range steps gives a flag, and both apply both limits, so
    // neither can pass a value that the other flags.
    expect(code.match(/> 80\b/g)).toHaveLength(2)
  })
})
