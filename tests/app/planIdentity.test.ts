// F11: a plan takes its identity from the project, not from the survey name or
// the moment it was rebuilt.
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDefaultSelectedRuleIds,
  createInitialProjectMetadata,
  importDemoDictionary,
} from '../../src/app/state/appState'

const identity = {
  projectId: '3f1c2a90-5b7d-4c21-9a6e-0d5b8f4e2c11',
  createdAt: '2027-01-02T09:00:00.000Z',
  revision: 3,
  contentFingerprint: '00112233aabbccdd',
}

function build(surveyName: string) {
  const project = { ...createInitialProjectMetadata(), surveyName }
  const variables = importDemoDictionary().variables
  const context = buildRuleEngineContext(project)

  return createCleaningPlanFromSelectedRules(
    project,
    variables,
    createDefaultSelectedRuleIds(variables, context),
    context,
    identity,
  )
}

afterEach(() => vi.useRealTimers())

describe('plan identity', () => {
  it('does not change when the survey is renamed', () => {
    expect(build('Renamed survey').id).toBe(build('First name').id)
    expect(build('First name').id).toBe(`project-${identity.projectId}`)
  })

  it('is byte identical when rebuilt later', () => {
    vi.useFakeTimers({ now: new Date('2027-01-02T10:00:00Z') })
    const first = JSON.stringify(build('Survey'))
    vi.setSystemTime(new Date('2027-03-04T10:00:00Z'))

    expect(JSON.stringify(build('Survey'))).toBe(first)
  })

  it('carries the revision and what it contains', () => {
    expect(build('Survey').metadata).toMatchObject({
      createdAt: identity.createdAt,
      projectRevision: 3,
      contentFingerprint: identity.contentFingerprint,
    })
  })
})
