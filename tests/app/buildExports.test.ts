import { describe, expect, it } from 'vitest'
import {
  officialStatisticsExamplePlans,
  validateCleaningPlan,
} from '../../src/core'
import {
  createDownloadArtifacts,
  createInitialProjectMetadata,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import type { LanguageCode } from '../../src/i18n/types'

const BUILD = '0.9.0 (abc1234+modified, 2027-01-02)'
const LANGUAGES = ['spss18', 'stata14', 'r', 'python'] as const

function exports(language: LanguageCode, build?: string) {
  const plan = officialStatisticsExamplePlans[0].createPlan()
  const scripts = renderScriptsForPlan(plan, [...LANGUAGES], language, build)
  const artifacts = createDownloadArtifacts(
    createInitialProjectMetadata(),
    plan.variables,
    plan,
    validateCleaningPlan(plan),
    scripts,
    language,
    undefined,
    build,
  )

  return { plan, artifacts }
}

describe('build identifier in exports', () => {
  it.each(['en', 'fr'] as const)('is in every download (%s)', (language) => {
    const { artifacts } = exports(language, BUILD)

    expect(artifacts).toHaveLength(6)
    for (const artifact of artifacts) {
      expect(artifact.content, artifact.id).toContain(BUILD)
    }
    const json = JSON.parse(artifacts[0].content) as {
      metadata: { appBuild?: string }
    }
    expect(json.metadata.appBuild).toBe(BUILD)
  })

  it('is left out when no build is given', () => {
    const { plan, artifacts } = exports('en')

    expect(artifacts[0].content).toBe(`${JSON.stringify(plan, null, 2)}\n`)
    for (const artifact of artifacts) {
      expect(artifact.content, artifact.id).not.toMatch(/App build|appBuild/)
    }
  })
})
