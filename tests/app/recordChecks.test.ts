import { readFileSync } from 'node:fs'
import Ajv2020 from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import planSchema from '../../docs/schemas/cleaning-plan-v1.schema.json'
import projectV1Schema from '../../docs/schemas/project-v1.schema.json'
import projectV2Schema from '../../docs/schemas/project-v2.schema.json'
import {
  buildRuleEngineContext,
  createDownloadArtifacts,
  importCsvDictionaryText,
  renderScriptsForPlan,
} from '../../src/app/state/appState'
import {
  compareSelections,
  confirmKey,
  correctVariableInState,
  createDecisionState,
  importVariables,
  plainVariables,
  removeVariableFromState,
  saveConsistencyRule,
  saveVariableInState,
  selectConsistencyRule,
  setDuplicateDecision,
  setKeyVariable,
  setRecordUnit,
} from '../../src/app/state/decisions'
import { emptyManualVariableForm } from '../../src/app/state/manualEntry'
import {
  duplicateCheckState,
  recordChecks,
  resolveRules,
} from '../../src/app/state/recordChecks'
import { contentFingerprint } from '../../src/app/state/project/content'
import {
  findSchemaProblem,
  type Schema,
} from '../../src/app/state/project/schema'
import type { DecisionState } from '../../src/app/state/workflowTypes'
import {
  TARGET_LANGUAGES,
  validateCleaningPlan,
  type CleaningPlan,
} from '../../src/core'
import {
  BUILD,
  idOf,
  opened,
  outputs,
  sampleProject,
  savedText,
} from './projectFixture'

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max',
  'household_id,Household,identifier,identifier,,,,',
  'person_id,Person,identifier,identifier,,,,',
  'planted,Planted,continuous,analysis,,999,0,',
  'harvested,Harvested,continuous,analysis,,999,0,',
  'crop,Crop,string,analysis,,,,',
].join('\n')

const imported = () =>
  importVariables(
    createDecisionState(),
    importCsvDictionaryText(dictionary).variables,
  )

const rule = {
  name: 'Harvest above planting',
  condition: 'harvested > planted',
  reason: 'Cannot harvest more than planted.',
}

function withKeyAndRule(): DecisionState {
  let state = imported()
  state = setRecordUnit(state, 'person')
  state = setKeyVariable(state, idOf(state, 'household_id'), true)
  state = setKeyVariable(state, idOf(state, 'person_id'), true)
  return saveConsistencyRule(state, rule).state
}

const project = (decisions: DecisionState) => ({
  ...sampleProject(),
  decisions,
})
const planOf = (decisions: DecisionState) =>
  outputs(project(decisions)).plan as CleaningPlan
const keySteps = (plan: CleaningPlan) =>
  plan.steps.filter((step) => step.parameters.recordKey === true)

const rename = (state: DecisionState, from: string, to: string) =>
  saveVariableInState(
    state,
    { ...emptyManualVariableForm, name: to, type: 'count' },
    from,
  ).state

describe('the record key', () => {
  it('is in the plan, with one duplicate check on it', () => {
    const plan = planOf(withKeyAndRule())

    expect(plan.record).toEqual({
      unit: 'person',
      key: ['household_id', 'person_id'],
      duplicateCheck: 'included',
    })
    expect(keySteps(plan).map(({ variables }) => variables)).toEqual([
      ['household_id', 'person_id'],
    ])
    expect(validateCleaningPlan(plan).errors).toEqual([])
  })

  it('survives a rename', () => {
    let state = createDecisionState()
    state = saveVariableInState(state, {
      ...emptyManualVariableForm,
      name: 'plot',
      type: 'count',
    }).state
    state = setKeyVariable(state, 'v1', true)
    state = rename(state, 'plot', 'parcel')

    expect(recordChecks(state).keyNames).toEqual(['parcel'])
  })

  it('is not shortened when a variable is removed: no check until confirmed', () => {
    const before = withKeyAndRule()
    let state = removeVariableFromState(before, 'person_id')

    expect(state.record.lostKey).toEqual(['person_id'])
    expect(planOf(state).record?.duplicateCheck).toBe('key_incomplete')
    expect(planOf(state).record?.key).toBeUndefined()
    expect(keySteps(planOf(state))).toEqual([])

    const context = buildRuleEngineContext(sampleProject().project)
    const comparison = compareSelections(
      { ...before, context },
      { ...state, context },
    )
    expect(comparison.lostKey).toEqual(['person_id'])
    expect(comparison.duplicateCheck).toBe('key_incomplete')

    state = confirmKey(state)
    expect(keySteps(planOf(state))[0].variables).toEqual(['household_id'])
  })

  it('is lost, not matched by name, when a dictionary is imported again', () => {
    const state = importVariables(
      withKeyAndRule(),
      importCsvDictionaryText(dictionary).variables,
    )

    expect(state.record).toEqual({
      unit: 'person',
      unitName: '',
      key: [],
      lostKey: ['household_id', 'person_id'],
    })
    expect(state.consistencyRules).toEqual([])
  })

  it('can be turned off, which the plan and the scripts say', () => {
    const state = setDuplicateDecision(withKeyAndRule(), 'deselected')
    const plan = planOf(state)

    expect(plan.record?.duplicateCheck).toBe('deselected')
    expect(keySteps(plan)).toEqual([])
    const scripts = renderScriptsForPlan(plan, TARGET_LANGUAGES, 'fr')
    TARGET_LANGUAGES.forEach((target) =>
      expect(scripts[target]!.content).toContain(
        'Les doublons d’enregistrements ne sont pas contrôlés',
      ),
    )
  })

  it('is said to be absent in every script and in the summary', () => {
    const value = project(imported())
    const { plan, selection } = outputs(value)
    const scripts = renderScriptsForPlan(plan!, TARGET_LANGUAGES, 'en')

    TARGET_LANGUAGES.forEach((target) =>
      expect(scripts[target]!.content).toContain(
        'Duplicate records are not checked: no record key is chosen.',
      ),
    )
    const summary = createDownloadArtifacts(
      value.project,
      plainVariables(value.decisions),
      plan,
      undefined,
      scripts,
      'en',
      {
        items: selection.items,
        overridesNotInEffect: [],
        context: buildRuleEngineContext(value.project),
        removed: [],
        record: {
          definition: value.decisions.record,
          keyNames: [],
          duplicateCheck: 'no_key',
        },
        rules: [],
      },
    ).find(({ id }) => id === 'summary-report')!.content

    expect(summary).toContain('Identifier key: Not chosen')
    expect(summary).toContain('no record key is chosen')
    expect(summary).toContain('No comparison rule was entered.')
  })

  it('warns when it holds a weight or a variable with missing codes', () => {
    let state = imported()
    state = setKeyVariable(state, idOf(state, 'planted'), true)

    expect(
      validateCleaningPlan(planOf(state)).warnings.map(({ code }) => code),
    ).toContain('key_variable_missing_codes')
  })

  it('changes the content fingerprint, as a rule does', () => {
    const fingerprint = (decisions: DecisionState) =>
      contentFingerprint(project(decisions))
    const base = imported()

    expect(fingerprint(setRecordUnit(base, 'plot'))).not.toBe(fingerprint(base))
    expect(
      fingerprint(setKeyVariable(base, idOf(base, 'person_id'), true)),
    ).not.toBe(fingerprint(base))
    expect(fingerprint(saveConsistencyRule(base, rule).state)).not.toBe(
      fingerprint(base),
    )
  })

  it('has one state for each reason not to check', () => {
    const state = withKeyAndRule()

    expect(duplicateCheckState(recordChecks(state), 'basic_validation')).toBe(
      'included',
    )
    expect(duplicateCheckState(recordChecks(state), 'documentation_only')).toBe(
      'not_in_preset',
    )
  })
})

describe('comparison rules', () => {
  it.each([
    ['harvested is more than planted', 'unparsed'],
    ['harvested - planted > 0', 'unparsed'],
    ['Harvested > planted', 'unknown_variable'],
    ['crop > planted', 'type_mismatch'],
    ['harvested == 999', 'declared_missing_code'],
  ])('does not accept %s', (condition, code) => {
    const { state, problems } = saveConsistencyRule(imported(), {
      ...rule,
      condition,
    })

    expect(state.consistencyRules).toEqual([])
    expect(problems).toMatchObject([{ code: 'condition', problem: { code } }])
  })

  it('needs a name and a reason', () => {
    expect(
      saveConsistencyRule(imported(), { ...rule, name: ' ', reason: '' })
        .problems,
    ).toEqual([{ code: 'name_required' }, { code: 'reason_required' }])
  })

  it('is a flag step of the analyst’s own under every preset unless deselected', () => {
    const state = withKeyAndRule()
    const step = planOf(state).steps.find(({ id }) => id === 'step_rule_r1')

    expect(step).toMatchObject({
      type: 'consistency_check',
      defaultAction: 'flag',
      variables: ['harvested', 'planted'],
      parameters: { source: 'analyst', condition: rule.condition },
    })
    expect(
      planOf(selectConsistencyRule(state, 'r1', false)).steps.filter(
        ({ parameters }) => parameters.source === 'analyst',
      ),
    ).toEqual([])
  })

  it('is rewritten from its parsed form when a variable is renamed', () => {
    let state = createDecisionState()

    for (const name of ['area', 'area_total']) {
      state = saveVariableInState(state, {
        ...emptyManualVariableForm,
        name,
        type: 'count',
      }).state
    }

    state = saveConsistencyRule(state, {
      ...rule,
      condition: 'area > area_total and not (area < 0 or missing(area_total))',
    }).state
    state = rename(state, 'area', 'plot_area')

    expect(state.consistencyRules[0].condition).toBe(
      'plot_area > area_total and not (plot_area < 0 or missing(area_total))',
    )
    expect(resolveRules(state)[0].problem).toBeUndefined()
  })

  it.each([
    ['removed', 'variable_removed'],
    ['retyped', 'type_mismatch'],
  ])('is kept and not executed when a variable is %s', (change, code) => {
    const before = withKeyAndRule()
    const state =
      change === 'removed'
        ? removeVariableFromState(before, 'planted')
        : correctVariableInState(before, 'planted', { type: 'string' })
    const [resolved] = resolveRules(state)
    const plan = planOf(state)

    expect(state.consistencyRules).toEqual(before.consistencyRules)
    expect(resolved.problem?.code).toBe(code)
    const scripts = renderScriptsForPlan(plan, TARGET_LANGUAGES, 'en')
    TARGET_LANGUAGES.forEach((target) =>
      expect(scripts[target]!.content).not.toMatch(
        /flag_step_rule_r1_consistency\s*(<-|=)/,
      ),
    )
  })

  it('keeps hostile text as text in all four scripts', () => {
    const hostile = 'x\n*/ .\nexecute ZZ.\n#\r\u2028ZZ "\'`$'
    const state = saveConsistencyRule(imported(), {
      name: hostile,
      condition: 'harvested > planted\nor harvested > 5',
      reason: hostile,
    }).state
    const plan = planOf(state)
    const scripts = renderScriptsForPlan(plan, TARGET_LANGUAGES, 'en')

    TARGET_LANGUAGES.forEach((target) => {
      const lines = scripts[target]!.content.split(/\r\n|[\n\r\u2028\u2029]/)
      const escaped = lines.filter(
        (line) => /ZZ|or harvested/.test(line) && !/^\s*(\*|#|\/\/)/.test(line),
      )
      expect(escaped, target).toEqual([])
    })
  })
})

describe('saved work', () => {
  const ajv = new Ajv2020({ allowUnionTypes: true })
  const valid = (value: unknown, schema: object) => {
    const ours = findSchemaProblem(value, schema as Schema) === undefined
    expect(ours).toBe(ajv.validate(schema, value))
    return ours
  }

  it('round-trips the key and the rules, and both schemas accept them', () => {
    const state = setDuplicateDecision(withKeyAndRule(), 'selected')
    const text = savedText(project(state))
    const result = opened(text)

    expect(result.project.decisions.record).toEqual(state.record)
    expect(result.project.decisions.consistencyRules).toEqual(
      state.consistencyRules,
    )
    expect(valid(JSON.parse(text), projectV2Schema)).toBe(true)
    const plan = JSON.parse(JSON.stringify(planOf(state))) as CleaningPlan
    plan.metadata.appBuild = BUILD
    expect(valid(plan, planSchema)).toBe(true)
  })

  it('restores the unit, key and selected rules from a plan', () => {
    const plan = planOf(withKeyAndRule())
    plan.metadata.appBuild = BUILD
    const result = opened(JSON.stringify(plan))
    const { decisions } = result.project

    expect(recordChecks(decisions)).toMatchObject({
      unit: 'person',
      keyNames: ['household_id', 'person_id'],
    })
    expect(decisions.consistencyRules).toMatchObject([rule])
    expect(outputs(result.project).plan!.steps).toEqual(plan.steps)
    expect(result.notices.map(({ code }) => code)).not.toContain(
      'plan_record_unknown',
    )
  })

  // Saved by the code before this change. Never regenerate it.
  const v1 = () =>
    readFileSync('tests/fixtures/project-v1.cleaning-project.json', 'utf8')

  it('opens a version 1 project, keeps its decisions and asks for the key', () => {
    const file = JSON.parse(v1()) as Record<string, never>
    expect(valid(file, projectV1Schema)).toBe(true)
    const result = opened(v1())
    const { decisions } = result.project

    expect(decisions.overrides).toEqual(file.overrides)
    // Saved again, every variable and decision is as it was.
    const again = JSON.parse(savedText(result.project)) as typeof file
    expect(again.variables).toEqual(file.variables)
    expect(again.removedDecisions).toEqual(file.removedDecisions)
    expect(decisions.record).toEqual({ unitName: '', key: [], lostKey: [] })
    expect(result.notices.map(({ code }) => code)).toEqual(
      expect.arrayContaining([
        'record_key_needed',
        'duplicate_deselected_kept',
      ]),
    )
    expect(keySteps(outputs(result.project).plan!)).toEqual([])
  })

  it('refuses a version 1 file that holds version 2 fields', () => {
    const file = JSON.parse(v1()) as Record<string, unknown>
    file.record = { unitName: '', key: [], lostKey: [] }

    expect(() => opened(JSON.stringify(file))).toThrow()
  })

  it.each(['cleaning-plan-v0.9.0.json', 'cleaning-plan-wp4.json'])(
    'renders the old plan %s as it stands, and guesses no key from it',
    (name) => {
      const text = readFileSync(`tests/fixtures/${name}`, 'utf8')
      const plan = JSON.parse(text) as CleaningPlan

      expect(valid(plan, planSchema)).toBe(true)
      expect(validateCleaningPlan(plan).errors).toEqual([])
      const result = opened(text)
      expect(result.project.decisions.record.key).toEqual([])
      expect(result.notices.map(({ code }) => code)).toContain(
        'plan_record_unknown',
      )
    },
  )
})

describe('an old per-identifier duplicate step', () => {
  it('still renders a duplicate check', () => {
    const plan = planOf(imported())
    const step = plan.steps.find(({ type }) => type === 'duplicate_id_check')!
    delete step.parameters.checkDuplicates
    const scripts = renderScriptsForPlan(plan, TARGET_LANGUAGES, 'en')

    TARGET_LANGUAGES.forEach((target) =>
      expect(scripts[target]!.content).toMatch(/dupid/),
    )
  })
})
