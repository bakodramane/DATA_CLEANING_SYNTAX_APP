// The sections of the summary report that say what was chosen and what each
// script checks. Nothing here has looked at data.
import type {
  CleaningPlan,
  CleaningStep,
  DuplicateCheckState,
  SurveyVariable,
  TargetLanguage,
} from '../../core'
import {
  translate,
  translateBlockedRuleReason,
  translateRuleLabel,
  type LanguageCode,
} from '../../i18n'
import {
  CHECK_STATUSES,
  countChecks,
  type ScriptCoverage,
} from '../../renderers'
import type { CleaningRule, RuleEngineContext } from '../../rules'
import { checkReasonText, verificationText } from './coverageText'
import type {
  DecisionReviewItem,
  RecordDefinition,
  RemovedDecision,
  ResolvedRule,
  RuleDecision,
} from './workflowTypes'
import type { OverrideNotInEffect } from './decisions'

/** The analyst's choices, which the plan itself does not record. */
export interface SummaryReview {
  context: RuleEngineContext
  items: DecisionReviewItem[]
  overridesNotInEffect: OverrideNotInEffect[]
  removed: RemovedDecision[]
  record?: {
    definition: RecordDefinition
    keyNames: string[]
    duplicateCheck: DuplicateCheckState
  }
  rules?: ResolvedRule[]
}

export interface SelectionLines {
  rules: ReadonlyMap<string, CleaningRule>
  planRules: CleaningRule[]
  /** Rule IDs the preset offers and those it selects for a variable. */
  presetDefaults: (variable: SurveyVariable) => {
    offered: string[]
    selected: string[]
  }
}

/** The name of a step's type, which for identifiers is the blank check only. */
export function stepTypeKey(step: CleaningStep): string {
  return step.type === 'duplicate_id_check' &&
    step.parameters.checkDuplicates === false
    ? 'stepType.missing_id_check'
    : `stepType.${step.type}`
}

/** The analyst's own words, shown as words in Markdown. */
export const markdownText = (value: string) =>
  value.replace(/[\r\n\u2028\u2029]+/g, ' ').replace(/[\\`*_[\]<>#|]/g, '\\$&')

/** The record unit, the key and the analyst's own rules. */
export function recordSections(
  language: LanguageCode,
  { record, rules = [] }: SummaryReview,
): string[] {
  const t = (key: string, values = {}) => translate(language, key, values)
  const colon = t('punctuation.colon')

  if (!record) {
    return []
  }

  const { definition, keyNames, duplicateCheck } = record
  const unit = !definition.unit
    ? t('summary.notChosen')
    : definition.unit === 'other' && definition.unitName.trim()
      ? markdownText(definition.unitName.trim())
      : t(`record.unit.${definition.unit}`)
  const key =
    definition.lostKey.length > 0
      ? t('summary.keyLost', {
          variables: markdownText(definition.lostKey.join(', ')),
        })
      : keyNames.length > 0
        ? keyNames.map((name) => `\`${cell(name)}\``).join(' + ')
        : t('summary.notChosen')

  return [
    `## ${t('summary.record')}`,
    `${t('summary.unit')}${colon} ${unit}`,
    `${t('summary.key')}${colon} ${key}`,
    t(`record.duplicates.${duplicateCheck}`),
    '',
    `## ${t('summary.ownRules')}`,
    ...(rules.length > 0
      ? rules.flatMap(({ rule, problem }) => [
          `- ${markdownText(rule.name)} (${t(rule.selected ? 'ruleForm.selected' : 'ruleForm.deselected')})`,
          `  - ${t('summary.ruleCondition')}${colon} \`${cell(rule.condition).replaceAll('`', "'")}\``,
          `  - ${t('summary.ruleReason')}${colon} ${markdownText(rule.reason)}`,
          ...(problem
            ? [
                `  - ${t('ruleForm.notApplicable')} ${markdownText(
                  t(`ruleForm.problem.${problem.code}`, {
                    variable: problem.variable ?? '',
                  }),
                )}`,
              ]
            : []),
        ])
      : [t('summary.ownRulesNone')]),
    '',
  ]
}

// Text from the dictionary or the analyst must not break a table or a list.
const cell = (value: string) =>
  value.replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|')

export function selectionSections(
  language: LanguageCode,
  review: SummaryReview,
  { rules, planRules, presetDefaults }: SelectionLines,
): string[] {
  const t = (key: string) => translate(language, key)
  const label = (ruleId: string) => {
    const rule = rules.get(ruleId)
    return rule ? translateRuleLabel(language, rule) : ruleId
  }
  const colon = t('punctuation.colon')
  const line = (variable: string, ruleId: string, mark: string) =>
    `- \`${cell(variable)}\`${colon} ${label(ruleId)} (${mark})`
  const decided = (decision: RuleDecision) => t(`summary.decision.${decision}`)
  const ignored = new Set(
    review.overridesNotInEffect.map(
      (entry) => `${entry.variableId}|${entry.rule.id}`,
    ),
  )
  const planLines = (mark: string) =>
    planRules.length > 0
      ? [
          `### ${t('summary.wholePlan')}`,
          ...planRules.map((rule) => `- ${label(rule.id)} (${mark})`),
        ]
      : []

  const defaults = review.items.flatMap(({ variable }) => {
    const { offered, selected } = presetDefaults(variable)

    return offered.map((ruleId) =>
      line(
        variable.name,
        ruleId,
        t(
          `summary.default.${selected.includes(ruleId) ? 'selected' : 'deselected'}`,
        ),
      ),
    )
  })
  const inEffect = review.items.flatMap((item) =>
    Object.entries(item.decisions)
      .filter(
        ([ruleId]) =>
          rules.has(ruleId) && !ignored.has(`${item.variableId}|${ruleId}`),
      )
      .map(([ruleId, decision]) =>
        line(item.variable.name, ruleId, decided(decision)),
      ),
  )
  const notInEffect = review.overridesNotInEffect.map(
    (entry) =>
      `${line(entry.variableName, entry.rule.id, decided(entry.decision))}${colon} ${translateBlockedRuleReason(language, entry.reason)}`,
  )
  // Decisions from a file whose rule this app does not have.
  notInEffect.push(
    ...review.items.flatMap((item) =>
      Object.entries(item.decisions)
        .filter(([ruleId]) => !rules.has(ruleId))
        .map(
          ([ruleId, decision]) =>
            `${line(item.variable.name, ruleId, decided(decision))}${colon} ${t('summary.unknownRule')}`,
        ),
    ),
  )
  const removed = review.removed.map((entry) =>
    line(entry.variableName, entry.ruleId, decided(entry.decision)),
  )
  const group = (title: string, lines: string[]) =>
    lines.length > 0 ? [`### ${t(title)}`, ...lines] : []
  const duplicates = review.record?.definition.duplicates

  if (duplicates) {
    inEffect.push(`- ${t(`summary.duplicateDecision.${duplicates}`)}`)
  }

  const decisions = [
    ...group('summary.decisionsInEffect', inEffect),
    ...group('notInEffect.title', notInEffect),
    ...group('notInEffect.removedReason', removed),
  ]
  const final = review.items.flatMap((item) =>
    item.selectedRuleIds.map((ruleId) =>
      line(
        item.variable.name,
        ruleId,
        t(`summary.mark.${item.decisions[ruleId] ? 'decision' : 'default'}`),
      ),
    ),
  )

  return [
    `## ${t('summary.presetDefaults')}`,
    t('summary.presetDefaultsHelp'),
    ...defaults,
    ...planLines(t('summary.mark.default')),
    '',
    `## ${t('summary.analystDecisions')}`,
    ...(decisions.length > 0 ? decisions : [t('summary.noDecisions')]),
    '',
    `## ${t('summary.finalSelection')}`,
    ...(final.length > 0 ? final : [t('summary.noneSelected')]),
    ...planLines(t('summary.mark.default')),
    '',
  ]
}

export interface LanguageCoverage {
  target: TargetLanguage
  name: string
  coverage: ScriptCoverage
}

/** `scripts` is undefined when the plan cannot be rendered. */
export function coverageSections(
  language: LanguageCode,
  plan: CleaningPlan | undefined,
  scripts: LanguageCoverage[] | undefined,
): string[] {
  const t = (key: string, values = {}) => translate(language, key, values)
  const heading = `## ${t('summary.coverage')}`

  if (!plan || !scripts) {
    return [heading, t('coverage.noScript'), '']
  }

  if (scripts.length === 0) {
    return [heading, t('coverage.noLanguage'), '']
  }

  const table = (header: string[], rows: string[][]) => [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`),
    '',
  ]

  // The steps are the same for every language; only what is written differs.
  function otherStepsTable() {
    const steps = scripts![0].coverage.otherSteps

    return steps.length > 0
      ? [
          `### ${t('coverage.otherSteps', { count: steps.length })}`,
          '',
          ...table(
            [t('coverage.step'), ...scripts!.map(({ name }) => name)],
            steps.map((step, index) => [
              step.stepId,
              ...scripts!.map(({ coverage }) =>
                t(`coverage.other.${coverage.otherSteps[index].status}`),
              ),
            ]),
          ),
        ]
      : []
  }

  return [
    heading,
    ...scripts.flatMap(({ target, name, coverage }) => {
      const counts = countChecks(coverage.checks)
      const without = coverage.checks.filter((check) => check.reason)

      return [
        `### ${name}`,
        verificationText(language, target),
        '',
        ...(coverage.duplicatesNotChecked
          ? [t(`coverage.duplicates.${coverage.duplicatesNotChecked}`), '']
          : []),
        ...table(
          [t('coverage.status'), t('coverage.checks')],
          [
            ...CHECK_STATUSES.map((status) => [
              t(`coverage.${status}`),
              String(counts[status]),
            ]),
            [t('coverage.total'), String(counts.total)],
          ],
        ),
        ...(without.length > 0
          ? table(
              [
                t('coverage.step'),
                t('table.variable'),
                t('coverage.status'),
                t('coverage.reason'),
              ],
              without.map((check) => [
                check.stepId,
                check.variables.join(', '),
                t(`coverage.${check.status}`),
                checkReasonText(language, check),
              ]),
            )
          : []),
        ...(coverage.unusableNames.length > 0
          ? [
              t('coverage.unusable', {
                names: coverage.unusableNames.join(', '),
              }),
              '',
            ]
          : []),
      ]
    }),
    ...otherStepsTable(),
  ]
}
