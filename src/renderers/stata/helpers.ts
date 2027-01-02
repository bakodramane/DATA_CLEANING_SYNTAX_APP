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

function sanitizeSingleLine(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
}

export function makeStataFilename(plan: CleaningPlan): string {
  return makeScriptFilename(plan, 'stata14-cleaning-script', 'do')
}

export function quoteStataString(value: string): string {
  return `"${sanitizeSingleLine(value).replace(/["`]/g, "'")}"`
}

export function formatStataValue(value: VariableValue): string {
  if (typeof value === 'string') {
    if (/^\.[a-z]$/i.test(value.trim())) {
      return value.trim().toLowerCase()
    }

    return quoteStataString(value)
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
  return `* ${message}`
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
