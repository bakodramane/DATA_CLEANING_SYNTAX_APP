// The summary says that no check was run, counts what each script checks, and
// keeps preset defaults, analyst decisions and the final selection apart.
import { describe, expect, it } from 'vitest'
import {
  buildRuleEngineContext,
  createCleaningPlanFromSelectedRules,
  createDownloadArtifacts,
  createInitialProjectMetadata,
  importCsvDictionaryText,
  renderScriptsForPlan,
  validatePlanForPreview,
} from '../../src/app/state/appState'
import {
  createDecisionState,
  deriveRuleSelection,
  importVariables,
  removeVariableFromState,
  setRuleDecision,
} from '../../src/app/state/decisions'
import { TARGET_LANGUAGES } from '../../src/core'
import { plannedChecks } from '../../src/renderers'
import type { LanguageCode } from '../../src/i18n'

const csv = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
  'age,Age,count,analysis,,,15,120,',
  'sex,Sex,nominal,analysis,1=Male; 2=Female,,,,',
  'hours,Hours,continuous,analysis,,,0,90,Ask if respondent is employed',
].join('\n')

function report(language: LanguageCode, invalid = false) {
  const project = createInitialProjectMetadata()
  const context = buildRuleEngineContext(project)
  let state = importVariables(
    createDecisionState(),
    importCsvDictionaryText(csv).variables,
  )
  const [age, sex] = state.variables
  state = setRuleDecision(
    state,
    age.id,
    'range_check_from_metadata',
    'deselected',
  )
  state = setRuleDecision(
    state,
    sex.id,
    'domain_check_from_labels',
    'deselected',
  )
  // Age has no value labels, so this decision has no effect.
  state = setRuleDecision(state, age.id, 'domain_check_from_labels', 'selected')
  state = setRuleDecision(state, sex.id, 'outlier_tukey_flag', 'selected')
  state = removeVariableFromState(state, 'sex')
  const selection = deriveRuleSelection({ ...state, context })
  const variables = state.variables.map(({ variable }) => variable)
  const plan = createCleaningPlanFromSelectedRules(
    project,
    variables,
    selection.selectedByName,
    context,
  )
  const validation = invalid
    ? { valid: false, issues: [], errors: [], warnings: [] }
    : validatePlanForPreview(plan)!
  const downloads = createDownloadArtifacts(
    project,
    variables,
    plan,
    validation,
    renderScriptsForPlan(plan, [...TARGET_LANGUAGES], language),
    language,
    { ...selection, context, removed: state.removed },
  )

  return {
    plan,
    content: downloads.find(({ id }) => id === 'summary-report')!.content,
  }
}

function section(content: string, title: string): string {
  const start = content.indexOf(`## ${title}\n`)
  expect(start, title).toBeGreaterThan(-1)
  const end = content.indexOf('\n## ', start + 1)
  return content.slice(start, end)
}

describe('summary report', () => {
  it('is titled as checks not run, and says so at the top', () => {
    const { content } = report('en')

    expect(content.split('\n')[0]).toBe('# Cleaning plan · checks not run')
    expect(content.slice(0, 300)).toContain(
      'No data was read and no check has been run.',
    )
    expect(report('fr').content.split('\n')[0]).toBe(
      '# Plan d’apurement · contrôles non exécutés',
    )
    expect(report('fr').content).toContain(
      'Aucune donnée n’a été lue et aucun contrôle n’a été exécuté.',
    )
  })

  it('has one table per language, totalling the checks of the plan', () => {
    const { content, plan } = report('en')
    const coverage = section(
      content,
      'Checks in each script (none has been run)',
    )
    const total = plannedChecks(plan).length

    expect(
      coverage.match(
        new RegExp(`Checks in the Cleaning Plan \\| ${total} `, 'g'),
      ),
    ).toHaveLength(4)
    expect(coverage).toContain('Not run in IBM SPSS.')
    expect(coverage).toContain('Verification: not run.')
    expect(coverage).toContain(
      'The condition text is not a supported condition.',
    )
  })

  it('lists the other steps once, with a column for each language', () => {
    const { content } = report('en')

    expect(content).toContain('| Step | SPSS v18 | Stata v14 | R | Python |')
    expect(content.match(/Other steps, not counted as checks/g)).toHaveLength(1)
    expect(
      content.match(/^\| step_age_preserve_variable_label \|.*$/gm),
    ).toEqual([
      '| step_age_preserve_variable_label | Commands written | Commands written | Commands written | Commands written |',
    ])
  })

  it('puts a space before each colon of the new French text', () => {
    const { content } = report('fr')

    for (const title of [
      'Contrôles de chaque script',
      'Valeurs par défaut du profil',
      'Décisions de l’analyste',
      'Sélection finale',
    ]) {
      const start = content.indexOf(`## ${title}`)
      const text = content.slice(start, content.indexOf('\n## ', start + 1))
      expect(text.match(/[^\s]:(\s|$)/gm), title).toBeNull()
    }
  })

  it('separates defaults, decisions and the final selection', () => {
    const { content } = report('en')
    const defaults = section(content, 'Preset defaults')
    const decisions = section(content, 'Analyst decisions')
    const final = section(content, 'Final selection')

    expect(defaults).toContain(
      '- `age`: Range check from metadata (default: selected)',
    )
    expect(defaults).not.toContain('decision:')
    expect(decisions).toContain(
      '- `age`: Range check from metadata (decision: not selected)',
    )
    expect(decisions).toContain('### Your decisions that are not in effect')
    expect(decisions).toMatch(
      /Domain check from labelled values \(decision: selected\): \S/,
    )
    expect(decisions).toContain('### The variable was removed.')
    expect(decisions).toContain('- `sex`: Domain check')
    expect(final).not.toContain('`age`: Range check from metadata')
    expect(final).toContain('(default)')
    expect(final).not.toContain('`sex`')
  })

  it('shows no counts for a plan that cannot be rendered', () => {
    const coverage = section(
      report('en', true).content,
      'Checks in each script (none has been run)',
    )

    expect(coverage).toContain('there are no check counts')
    expect(coverage).not.toContain('|')
  })
})
