import type { CleaningPlan, CleaningStep, VariableValue } from '../../core'
import {
  rendererCitationKeys,
  rendererComment,
  rendererReviewRequirement,
  rendererStepRationale,
  rendererWarning,
  sanitizeCommentText,
  type LanguageCode,
} from '../../i18n'
import {
  formatGeneratedAt,
  makeScriptFilename,
  renderRevisionLine,
} from '../helpers'

export function makeStataFilename(plan: CleaningPlan): string {
  return makeScriptFilename(plan, 'stata14-cleaning-script', 'do')
}

// Stata expands $name and `name' everywhere, inside strings and comments too,
// and has no escape for a quote that a do-file can rely on. Values that a
// script compares are therefore built from char() codes, which is exact. A
// label can only be a literal: what it cannot hold is replaced, with a warning.
const NEEDS_CODE = /[$`"\\\p{Cc}\u2028\u2029]|\/(?=[*/])|\*(?=\/)/uy

/** A string in an expression, with exactly the same value. */
export function quoteStataExpression(value: string): string {
  const parts: string[] = []
  let literal = ''
  const endLiteral = () => {
    if (literal) {
      parts.push(`"${literal}"`)
      literal = ''
    }
  }

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index]
    NEEDS_CODE.lastIndex = index
    // An apostrophe straight after the opening quote would close a compound
    // quote that the expression is held in.
    const coded =
      NEEDS_CODE.test(value) || (character === "'" && literal === '')

    if (coded) {
      const code = character.charCodeAt(0)
      endLiteral()
      parts.push(code < 128 ? `char(${code})` : `uchar(${code})`)
    } else {
      literal += character
    }
  }

  endLiteral()

  return parts.join(' + ') || '""'
}

/** Text for a label or a message: a literal, changed where it has to be. */
export function quoteStataString(value: string): string {
  return `"${stataLiteralText(value)}"`
}

export function stataLiteralText(value: string): string {
  return (
    value
      .replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')
      .replace(/["`]/g, "'")
      .replaceAll('$', '[dollar]')
      // Comment markers; // is one only after a space, so URLs stay.
      .replace(/(^|\s)\/(?=\/)/g, '$1/ ')
      .replace(/\/(?=\*)|\*(?=\/)/g, '$& ')
  )
}

export function formatStataValue(value: VariableValue): string {
  if (typeof value === 'string') {
    if (/^\.[a-z]$/i.test(value.trim())) {
      return value.trim().toLowerCase()
    }

    return quoteStataExpression(value)
  }

  if (typeof value === 'boolean') {
    return value ? '1' : '0'
  }

  return Number.isFinite(value) ? String(value) : '.'
}

export function formatStataList(values: VariableValue[]): string {
  return values.map(formatStataValue).join(' ')
}

export function formatStataCommaList(values: VariableValue[]): string {
  return values.map(formatStataValue).join(', ')
}

export function stataComment(message: string): string {
  // Macros are expanded in comments too.
  const text = sanitizeCommentText(message).replaceAll('$', '[dollar]')

  return `* ${text}`
}

export function renderStataTitleBlock(
  plan: CleaningPlan,
  generatedAt?: Date | string,
  language: LanguageCode = 'en',
): string {
  const assumptions =
    plan.metadata.assumptions.length > 0
      ? plan.metadata.assumptions.map((assumption) =>
          stataComment(`- ${sanitizeCommentText(assumption)}`),
        )
      : [stataComment(`- ${rendererComment(language, 'title.noAssumptions')}`)]

  return [
    stataComment(rendererComment(language, 'title.banner')),
    stataComment(rendererComment(language, 'title.name')),
    stataComment(rendererComment(language, 'title.target.stata')),
    stataComment(
      rendererComment(language, 'title.timestamp', {
        generatedAt: formatGeneratedAt(generatedAt),
      }),
    ),
    stataComment(
      rendererComment(language, 'title.plan', { title: plan.metadata.title }),
    ),
    stataComment(rendererComment(language, 'title.planId', { id: plan.id })),
    stataComment(
      rendererComment(language, 'title.planVersion', {
        version: plan.metadata.version,
      }),
    ),
    ...renderRevisionLine(plan, language).map(stataComment),
    stataComment(rendererComment(language, 'title.versionAssumption.stata')),
    stataComment(rendererComment(language, 'title.assumptions')),
    ...assumptions,
    stataComment(
      rendererWarning(
        language,
        rendererComment(language, 'title.reviewWarning'),
      ),
    ),
    stataComment(rendererComment(language, 'title.noOverwrite.flags')),
    stataComment(rendererComment(language, 'title.banner')),
  ].join('\n')
}

export function renderStataStepComment(
  step: CleaningStep,
  language: LanguageCode = 'en',
): string {
  return [
    stataComment(rendererComment(language, 'step.separator')),
    stataComment(rendererComment(language, 'step.id', { id: step.id })),
    stataComment(rendererComment(language, 'step.type', { type: step.type })),
    stataComment(
      rendererComment(language, 'step.variables', {
        variables:
          step.variables.join(', ') || rendererComment(language, 'step.none'),
      }),
    ),
    stataComment(
      rendererComment(language, 'step.rationale', {
        rationale: rendererStepRationale(language, step),
      }),
    ),
    stataComment(
      rendererComment(language, 'step.citation', {
        citations: rendererCitationKeys(language, step.citationKeys),
      }),
    ),
    stataComment(
      rendererComment(language, 'step.reviewRequirement', {
        requirement: rendererReviewRequirement(language, step.requiresReview),
      }),
    ),
    stataComment(rendererComment(language, 'step.separator')),
  ].join('\n')
}

// inlist() takes 10 arguments for text and 250 for numbers, the tested value
// included, so long lists are split.
export function stataInList(name: string, values: VariableValue[]): string {
  const size = values.some((value) => typeof value === 'string') ? 9 : 249
  const calls: string[] = []

  for (let start = 0; start < values.length; start += size) {
    calls.push(
      `inlist(${name}, ${formatStataCommaList(values.slice(start, start + size))})`,
    )
  }

  return calls.length === 1 ? calls[0] : `(${calls.join(' | ')})`
}
