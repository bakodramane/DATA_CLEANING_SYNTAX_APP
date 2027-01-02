// A Cleaning Plan records the result, not the choices behind it. It is turned
// into a project as far as it can be, and everything else is listed.
import {
  canonicalJson,
  stepRuleIds,
  TARGET_LANGUAGES,
  type CleaningPlan,
  type CleaningStep,
} from '../../../core'
import {
  defaultMethodologyPreset,
  getRecommendedPlanRules,
  isMethodologyPresetId,
  loadDefaultRules,
} from '../../../rules'
import {
  buildRuleEngineContext,
  createInitialProjectMetadata,
  getDefaultSelectedRuleIdsForPreset,
  getPresetRuleOptions,
} from '../appState'
import type {
  DecisionState,
  ProjectMetadata,
  RuleDecision,
} from '../workflowTypes'
import { contentFingerprint, derivePlan } from './content'
import { emptyHistory } from './history'
import type { Notice } from './messages'
import type { OpenOptions, SavedProject } from './projectFile'

const PRESET_ASSUMPTION = /^Methodology preset: ([a-z_]+)\.$/
const DEFAULT_TITLE = 'Draft survey cleaning plan'
const RULE_ID = /^[A-Za-z0-9_.-]{1,200}$/
// Parameters that only describe how the step was put together.
const DESCRIPTIVE = new Set([
  'ruleId',
  'ruleFamily',
  'ruleWarnings',
  'combinedRuleIds',
  'combinedRationales',
  'source',
])

export function convertPlan(
  plan: CleaningPlan,
  options: OpenOptions,
): { project: SavedProject; notices: Notice[] } {
  const notices: Notice[] = [{ code: 'converted_from_plan' }]
  const recorded = plan.metadata.assumptions
    .map((line) => PRESET_ASSUMPTION.exec(line)?.[1])
    .find((preset) => preset !== undefined)
  const preset =
    recorded && isMethodologyPresetId(recorded) ? recorded : undefined

  if (!preset) {
    notices.push({
      code: 'plan_preset_unknown',
      params: { used: defaultMethodologyPreset },
    })
  }

  const projectMetadata: ProjectMetadata = {
    ...createInitialProjectMetadata(),
    surveyName:
      plan.metadata.title === DEFAULT_TITLE
        ? ''
        : // eslint-disable-next-line no-control-regex
          plan.metadata.title.replace(/[\u0000-\u001f\u007f]+/g, ' '),
    notes: (plan.notes ?? [])
      .filter((note) => !note.startsWith('Methodology preset:'))
      .join('\n'),
    methodologyPreset: preset ?? defaultMethodologyPreset,
    targetLanguages: [...TARGET_LANGUAGES],
  }
  notices.push(
    { code: 'plan_targets_unknown' },
    { code: 'plan_language_unknown', params: { used: options.language } },
    { code: 'plan_details_unknown' },
    { code: 'plan_decision_origin_unknown' },
    { code: 'plan_import_warnings_unknown' },
    { code: 'plan_imported_values_unknown' },
    { code: 'plan_removed_variables_unknown' },
    { code: 'plan_history_unknown' },
  )

  const decisions = inferDecisions(plan, projectMetadata, notices)
  const content = {
    language: options.language,
    project: projectMetadata,
    decisions,
  }
  // A new project: its content need not be that of the one the plan came from.
  const project: SavedProject = {
    ...content,
    projectId: options.newProjectId,
    revision: 1,
    createdAt: plan.metadata.createdAt,
    importWarnings: [],
    history: emptyHistory(),
  }

  notices.push(...compareSteps(plan, project))

  return { project, notices }
}

function inferDecisions(
  plan: CleaningPlan,
  project: ProjectMetadata,
  notices: Notice[],
): DecisionState {
  const context = buildRuleEngineContext(project)
  const ruleById = new Map(loadDefaultRules().map((rule) => [rule.id, rule]))
  const recorded = recordedRules(plan.steps)
  const overrides: DecisionState['overrides'] = {}
  const variables = plan.variables.map((variable, index) => {
    const id = `v${index + 1}`
    const inPlan = recorded.get(variable.name) ?? new Set<string>()
    const defaults = new Set(
      getDefaultSelectedRuleIdsForPreset(
        getPresetRuleOptions(variable, context),
        context,
      ),
    )
    const differences: Array<[string, RuleDecision]> = [
      ...[...inPlan]
        .filter(
          (ruleId) =>
            !defaults.has(ruleId) && ruleById.get(ruleId)?.scope !== 'plan',
        )
        .map((ruleId): [string, RuleDecision] => [ruleId, 'selected']),
      ...[...defaults]
        .filter((ruleId) => !inPlan.has(ruleId))
        .map((ruleId): [string, RuleDecision] => [ruleId, 'deselected']),
    ]

    differences.forEach(([ruleId, decision]) => {
      overrides[id] = { ...overrides[id], [ruleId]: decision }
      notices.push({
        code: 'plan_decision_inferred',
        params: { variable: variable.name, ruleId, decision },
      })
    })

    return { id, variable }
  })

  return {
    variables,
    overrides,
    removed: [],
    nextVariableNumber: variables.length + 1,
  }
}

// The rules each variable's own steps name.
function recordedRules(steps: CleaningStep[]): Map<string, Set<string>> {
  const recorded = new Map<string, Set<string>>()

  steps
    .filter((step) => !step.id.startsWith('step_plan_'))
    .filter((step) => step.variables.length === 1)
    .forEach((step) => {
      const own = recorded.get(step.variables[0]) ?? new Set<string>()
      stepRuleIds(step)
        .filter((ruleId) => RULE_ID.test(ruleId))
        .forEach((ruleId) => own.add(ruleId))
      recorded.set(step.variables[0], own)
    })

  return recorded
}

/** What the plan says that the project made from it would not say again. */
function compareSteps(plan: CleaningPlan, project: SavedProject): Notice[] {
  const derived = derivePlan(project, {
    projectId: project.projectId,
    createdAt: project.createdAt,
    revision: project.revision,
    contentFingerprint: contentFingerprint(project),
  }).plan
  const steps = derived?.steps ?? []
  const key = (ruleId: string, step: CleaningStep) =>
    `${ruleId}|${step.id.startsWith('step_plan_') ? '' : step.variables[0]}`
  const byRule = new Map(
    steps.flatMap((step) =>
      stepRuleIds(step).map((ruleId) => [key(ruleId, step), step] as const),
    ),
  )
  const matched = new Set<CleaningStep>()
  const notices = plan.steps.flatMap((step): Notice[] => {
    const ruleIds = stepRuleIds(step)
    const found = ruleIds.map((ruleId) => byRule.get(key(ruleId, step)))
    const same = found.filter((item) => item !== undefined)

    same.forEach((item) => matched.add(item))

    if (ruleIds.length === 0 || same.length < found.length) {
      return [{ code: 'plan_step_not_restored', params: { stepId: step.id } }]
    }

    return same.every((item) => saysTheSame(step, item))
      ? []
      : [{ code: 'plan_step_differs', params: { stepId: step.id } }]
  })
  const planRules = new Set(
    getRecommendedPlanRules(
      loadDefaultRules(),
      buildRuleEngineContext(project.project),
    ).map((rule) => rule.id),
  )

  return [
    ...notices,
    ...steps
      .filter(
        (step) =>
          !matched.has(step) &&
          stepRuleIds(step).some((ruleId) => planRules.has(ruleId)),
      )
      .map(
        (step): Notice => ({
          code: 'plan_step_added',
          params: { stepId: step.id },
        }),
      ),
    ...(derived &&
    canonicalJson(derived.metadata.assumptions) !==
      canonicalJson(plan.metadata.assumptions)
      ? [{ code: 'plan_assumptions_differ' as const }]
      : []),
  ]
}

// Everything the recorded step sets must be set the same way again.
function saysTheSame(recorded: CleaningStep, derived: CleaningStep): boolean {
  const names = new Set([...Object.keys(recorded.parameters), 'min', 'max'])

  return (
    recorded.type === derived.type &&
    recorded.defaultAction === derived.defaultAction &&
    canonicalJson(recorded.variables) === canonicalJson(derived.variables) &&
    [...names]
      .filter((name) => !DESCRIPTIVE.has(name))
      .every(
        (name) =>
          canonicalJson(recorded.parameters[name]) ===
          canonicalJson(derived.parameters[name]),
      )
  )
}
