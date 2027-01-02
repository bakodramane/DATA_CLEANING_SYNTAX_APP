// A Cleaning Plan records the result, not the choices behind it. It is turned
// into a project as far as it can be, and everything else is listed.
import {
  canonicalJson,
  conditionVariables,
  parseCondition,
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
import {
  emptyRecord,
  KEY_STEP_ID,
  presetChecksDuplicates,
  RULE_STEP_PREFIX,
} from '../recordChecks'
import type {
  ConsistencyRule,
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
  const context = {
    ...buildRuleEngineContext(project),
    recordKey: plan.record?.key,
  }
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

  return restoreRecordChecks(
    plan,
    {
      variables,
      overrides,
      removed: [],
      nextVariableNumber: variables.length + 1,
      record: emptyRecord(),
      consistencyRules: [],
      nextRuleNumber: 1,
    },
    project,
    notices,
  )
}

// The record unit, key and analyst rules, which only newer plans hold.
function restoreRecordChecks(
  plan: CleaningPlan,
  state: DecisionState,
  project: ProjectMetadata,
  notices: Notice[],
): DecisionState {
  const ids = new Map(
    state.variables.map(({ id, variable }) => [variable.name, id]),
  )
  const recorded = plan.record
  let nextVariableNumber = state.nextVariableNumber
  const record = emptyRecord()

  if (recorded) {
    const { unit, unitName, key = [], duplicateCheck } = recorded

    if (unit) {
      record.unit = unit
    }

    record.unitName = unitName ?? ''
    record.key = [...new Set(key.flatMap((name) => ids.get(name) ?? []))]
    record.lostKey = key.filter((name) => !ids.has(name))

    if (duplicateCheck === 'deselected') {
      record.duplicates = 'deselected'
    } else if (
      duplicateCheck === 'included' &&
      !presetChecksDuplicates(project.methodologyPreset)
    ) {
      record.duplicates = 'selected'
    }

    notices.push({ code: 'plan_deselected_rules_unknown' })
  }

  if (!recorded?.key) {
    notices.push({ code: 'plan_record_unknown' })
  }

  const rules = new Map<string, ConsistencyRule>()

  plan.steps.forEach((step) => {
    const { source, analystRuleId, ruleName, condition, unavailable } =
      step.parameters

    if (
      source !== 'analyst' ||
      typeof analystRuleId !== 'string' ||
      !/^r[1-9][0-9]{0,8}$/.test(analystRuleId) ||
      step.id !== `${RULE_STEP_PREFIX}${analystRuleId}` ||
      typeof ruleName !== 'string' ||
      typeof condition !== 'string'
    ) {
      return
    }

    const parsed = parseCondition(condition)
    const refs = (parsed ? conditionVariables(parsed) : []).flatMap((name) => {
      const id = ids.get(name)

      return id ? [{ id, name }] : []
    })

    // A rule that could not be applied stays so, under an ID no variable has.
    if (unavailable) {
      const name = String((unavailable as { variable?: unknown }).variable)
      refs.push({ id: `v${nextVariableNumber++}`, name })
    }

    rules.set(analystRuleId, {
      id: analystRuleId,
      name: ruleName,
      condition,
      reason: step.rationale,
      selected: true,
      refs,
    })
  })

  const consistencyRules = [...rules.values()]

  return {
    ...state,
    nextVariableNumber,
    record,
    consistencyRules,
    nextRuleNumber:
      1 +
      consistencyRules.reduce(
        (highest, { id }) => Math.max(highest, Number(id.slice(1))),
        0,
      ),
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

    // The key check and the analyst's rules are made by no rule of the library.
    if (step.id === KEY_STEP_ID || step.id.startsWith(RULE_STEP_PREFIX)) {
      const again = steps.find(({ id }) => id === step.id)

      if (!again) {
        return [{ code: 'plan_step_not_restored', params: { stepId: step.id } }]
      }

      matched.add(again)
      return saysTheSame(step, again)
        ? []
        : [{ code: 'plan_step_differs', params: { stepId: step.id } }]
    }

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
