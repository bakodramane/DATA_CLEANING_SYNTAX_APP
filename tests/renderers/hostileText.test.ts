// Text from a dictionary or a project file stays text in all four languages.
import { describe, expect, it } from 'vitest'
import { renderScriptsForPlan } from '../../src/app/state/appState'
import { TARGET_LANGUAGES } from '../../src/core'
import { METHODOLOGY_PRESETS } from '../../src/rules'
import {
  quoteStataExpression,
  quoteStataString,
} from '../../src/renderers/stata/helpers'
import { MARK, PAYLOADS } from './hostilePayload'
import { hostileTextPlan } from './hostileTextPlan'
import { splitScript } from './scriptText'

describe.each(PAYLOADS.map((payload, index) => [index, payload] as const))(
  'hostile text %i',
  (_index, payload) => {
    it.each(TARGET_LANGUAGES)('stays text in %s', (language) => {
      METHODOLOGY_PRESETS.forEach((preset) => {
        const script = renderScriptsForPlan(hostileTextPlan(payload, preset), [
          language,
        ])[language]!
        const { code, strings, comments, problems } = splitScript(
          language,
          script.content,
        )

        expect(problems).toEqual([])
        expect(code).not.toContain(MARK)
        expect([...strings, ...comments].join('\n')).toContain(MARK)

        if (language === 'stata14') {
          // Macros expand inside strings and comments too.
          expect(script.content).not.toContain('$')
          expect(script.content).not.toMatch(new RegExp(`\`[="]?${MARK}`))
          expect(comments.filter((line) => /\/\*|\/\/\//.test(line))).toEqual(
            [],
          )
        }
      })
    })
  },
)

// Reads back what a Stata string expression evaluates to.
function evaluate(expression: string): string {
  const parts = expression.match(/"[^"]*"|u?char\(\d+\)/g)!

  expect(parts.join(' + ')).toBe(expression)

  return parts
    .map((part) =>
      part.startsWith('"')
        ? part.slice(1, -1)
        : String.fromCodePoint(Number(/\d+/.exec(part)![0])),
    )
    .join('')
}

describe('Stata text', () => {
  const values = [
    '',
    'D01',
    "Côte d'Ivoire",
    "'start",
    "end'",
    '$x ${y}',
    "`local' `=1+1'",
    'say "no"',
    'C:\\dir\\',
    'a//b ///',
    '/* x */',
    'line\nbreak\u2028again\u0085',
    'http://x',
  ]

  it('writes values in expressions exactly', () => {
    values.forEach((value) => {
      const written = quoteStataExpression(value)

      expect(evaluate(written)).toBe(value)
      // No piece may open or close a compound quote, or start a macro.
      expect(written).not.toMatch(/[$`\n\u2028]|"'|\/\/|\/\*|\*\//)
    })
  })

  it('leaves ordinary labels as they are', () => {
    for (const label of ["Chef d'exploitation (ha)", 'C:\\dir', 'http://x']) {
      expect(quoteStataString(label)).toBe(`"${label}"`)
    }
  })

  it('warns when a label cannot be written exactly', () => {
    const script = renderScriptsForPlan(
      hostileTextPlan('Income in $', 'basic_validation'),
      ['stata14'],
    ).stata14!

    expect(script.content).toContain('"Income in [dollar]"')
    expect(script.warnings.join('\n')).toMatch(/label of "income".*replaced/)
    expect(script.content).toContain('WARNING: Stata cannot hold')
  })
})
