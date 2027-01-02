// Acceptance: no output presents a comment-only step as a completed check.
// tests/renderers/coverage.test.ts holds the English scripts to their counts;
// this adds French, the summary, the plan JSON and the interface.
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CoverageSummary } from '../../src/app/components/CoverageSummary'
import {
  createDownloadArtifacts,
  createInitialProjectMetadata,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import {
  officialStatisticsDemoDictionaries,
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type CleaningPlan,
} from '../../src/core'
import { translate } from '../../src/i18n'
import { en } from '../../src/i18n/dictionaries/en'
import { fr } from '../../src/i18n/dictionaries/fr'
import type { LanguageCode } from '../../src/i18n/types'
import { I18nProvider } from '../../src/i18n/useI18n'
import { countChecks } from '../../src/renderers/coverage'
import { methodologyPresetDefinitions } from '../../src/rules'
import { buildPlan } from '../exec/harness'
import { hostilePlan } from '../renderers/hostilePlan'
import {
  createAgricultureGoldenPlan,
  createHouseholdGoldenPlan,
  createStructuralMissingGoldenPlan,
} from '../renderers/rendererTestFixture'

const INTERFACE: LanguageCode[] = ['en', 'fr']

// Wording that would report a result. Single words such as "completed" also
// occur in variable labels, so a claim is matched with what it is about.
const CLAIMS =
  /\b(checks?|flags?|validation|data)( (has|have|was|were))?( been)? (passed|completed|succeeded|verified)\b|\b(passed|completed) (all |the )?checks?\b|\bno (breaches|issues|anomalies|problems)( were)? (found|detected)\b|(contrôles?|données)( (a|ont))?( été)? (réussis?|terminée?s?|effectuée?s?|validée?s?|vérifiée?s?)(?![a-zé])|aucune (anomalie|erreur) détectée/i

it('recognises a claim of a result, and not ordinary wording', () => {
  for (const claim of [
    'All checks passed.',
    'Check completed',
    'The data has been verified',
    'No breaches found',
    'Contrôles terminés',
    'Les contrôles ont été effectués',
    'Aucune anomalie détectée',
  ]) {
    expect(claim).toMatch(CLAIMS)
  }
  for (const text of [
    'Cleaning plan · checks not run',
    'Plan d’apurement · contrôles non exécutés',
    'Highest education completed',
  ]) {
    expect(text).not.toMatch(CLAIMS)
  }
})

const plans: [string, CleaningPlan][] = [
  ...officialStatisticsDemoDictionaries.flatMap(({ id, csv }) =>
    methodologyPresetDefinitions.map((preset): [string, CleaningPlan] => [
      `${id} ${preset.id}`,
      buildPlan(csv, preset.id),
    ]),
  ),
  ['household golden', createHouseholdGoldenPlan()],
  ['agriculture golden', createAgricultureGoldenPlan()],
  ['structural golden', createStructuralMissingGoldenPlan()],
  ['hostile', hostilePlan()],
  [
    'v0.9.0',
    JSON.parse(
      readFileSync('tests/fixtures/cleaning-plan-v0.9.0.json', 'utf8'),
    ) as CleaningPlan,
  ],
]

describe.each(INTERFACE)('no check is presented as done (%s)', (language) => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(plans)('%s', (_name, plan) => {
    const scripts = renderScriptsForPlan(plan, [...TARGET_LANGUAGES], language)
    const validation = validateCleaningPlan(plan)
    const artifacts = createDownloadArtifacts(
      {
        ...createInitialProjectMetadata(),
        targetLanguages: [...TARGET_LANGUAGES],
      },
      plan.variables,
      plan,
      validation,
      scripts,
      language,
    )
    const summary = artifacts.find(({ id }) => id === 'summary-report')!.content
    const json = artifacts.find(
      ({ id }) => id === 'cleaning-plan-json',
    )!.content

    // An invalid plan gives no script and no counts.
    expect(artifacts).toHaveLength(validation.valid ? 6 : 2)
    expect(summary).toContain(translate(language, 'summary.title'))
    expect(summary).toContain(translate(language, 'summary.notRun'))
    for (const { id, content } of artifacts) {
      const at = content.search(CLAIMS)
      expect(at < 0 ? '' : content.slice(at - 80, at + 40), id).toBe('')
    }

    const exported = JSON.parse(json) as CleaningPlan
    expect(json).not.toMatch(/"(executed|passed|completed|result|status_run)"/)

    vi.stubGlobal('window', { localStorage: { getItem: () => language } })
    for (const target of TARGET_LANGUAGES) {
      const { coverage, content } = scripts[target]!
      const counts = countChecks(coverage.checks)
      const ids = new Set(coverage.checks.map(({ stepId }) => stepId))

      // A step listed apart is never also counted as a check, and one that is
      // only a comment is not claimed as supported in the plan.
      for (const other of coverage.otherSteps) {
        expect(ids.has(other.stepId), other.stepId).toBe(false)
        if (other.status === 'comment_only') {
          const step = exported.steps.find(({ id }) => id === other.stepId)!
          expect(
            step.rendererSupport[target]?.status,
            `${target} ${other.stepId}`,
          ).not.toBe('supported')
        }
      }
      for (const check of coverage.checks) {
        if (check.status !== 'executable') {
          expect(check.reason, check.stepId).toBeDefined()
        }
      }
      expect(content.match(CLAIMS)?.[0], target).toBeUndefined()

      const markup = renderToStaticMarkup(
        createElement(I18nProvider, {
          children: createElement(CoverageSummary, { target, coverage }),
        }),
      )
      expect(markup).toContain(
        renderToStaticMarkup(
          createElement('p', null, translate(language, 'coverage.notRun')),
        ).slice(3, -4),
      )
      for (const status of [
        'executable',
        'requires_adaptation',
        'unavailable',
      ] as const) {
        expect(markup).toMatch(
          new RegExp(`data-status="${status}"[^>]*>.*?\\b${counts[status]}\\b`),
        )
      }
      expect(markup.match(CLAIMS)?.[0]).toBeUndefined()
    }
  })

  it('has no interface text that reads as a result', () => {
    const dictionary: Record<string, string> = language === 'en' ? en : fr

    expect(
      Object.entries(dictionary).filter(([, text]) => CLAIMS.test(text)),
    ).toEqual([])
  })
})
