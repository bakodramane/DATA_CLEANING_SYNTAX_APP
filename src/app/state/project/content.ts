// The content of a project: everything that can change the plan, the scripts or
// the summary. The revision rises when it changes, and only then.
import { fingerprint } from '../../../core'
import type { LanguageCode } from '../../../i18n'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
} from '../appState'
import { deriveRuleSelection, plainVariables } from '../decisions'
import { recordChecks, withRecordKey } from '../recordChecks'
import type {
  DecisionState,
  PlanIdentity,
  ProjectMetadata,
} from '../workflowTypes'

export interface ProjectContent {
  language: LanguageCode
  project: ProjectMetadata
  decisions: DecisionState
}

export interface RevisionMark {
  revision: number
  contentFingerprint: string
}

export function contentFingerprint({
  language,
  ...content
}: ProjectContent): string {
  return fingerprint({ language, ...checkedContent(content) })
}

/**
 * The same without the interface language, which changes no check. Anything
 * else that a project holds stays in, whether or not it alters a check.
 */
export function checksFingerprint(
  content: Omit<ProjectContent, 'language'>,
): string {
  return fingerprint(checkedContent(content))
}

function checkedContent({
  project,
  decisions,
}: Omit<ProjectContent, 'language'>) {
  // The next ID number changes no output.
  const { variables, overrides, removed, record, consistencyRules } = decisions

  return {
    project,
    variables,
    overrides,
    removed,
    record,
    consistencyRules,
  }
}

/** The same object when the content is unchanged. */
export function trackRevision(
  mark: RevisionMark,
  fingerprintNow: string,
): RevisionMark {
  return mark.contentFingerprint === fingerprintNow
    ? mark
    : { revision: mark.revision + 1, contentFingerprint: fingerprintNow }
}

/** The selection and the plan, which are never stored. */
export function derivePlan(
  { project, decisions }: ProjectContent,
  identity: PlanIdentity,
) {
  const context = withRecordKey(buildRuleEngineContext(project), decisions)
  const selection = deriveRuleSelection({ ...decisions, context })
  const variables = plainVariables(decisions)
  const plan =
    variables.length > 0
      ? createCleaningPlanFromSelectedRules(
          project,
          variables,
          selection.selectedByName,
          context,
          {
            ...identity,
            checksFingerprint: checksFingerprint({ project, decisions }),
          },
          recordChecks(decisions),
        )
      : undefined

  return { context, selection, variables, plan }
}

/** A random version 4 UUID. Works also where the page is not served securely. */
export function createProjectId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0'))

  return [
    hex.slice(0, 4),
    hex.slice(4, 6),
    hex.slice(6, 8),
    hex.slice(8, 10),
    hex.slice(10),
  ]
    .map((part) => part.join(''))
    .join('-')
}
