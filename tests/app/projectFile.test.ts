import { readFileSync } from 'node:fs'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { describe, expect, it } from 'vitest'
import planSchema from '../../docs/schemas/cleaning-plan-v1.schema.json'
import projectSchema from '../../docs/schemas/project-v2.schema.json'
import {
  importCsvDictionaryText,
  importDdiXmlDictionaryText,
  importDemoDictionary,
  importExcelDictionaryBytes,
  importSpssSavMetadataBytes,
  importStataDtaMetadataBytes,
} from '../../src/app/state/appState'
import {
  createDecisionState,
  importVariables,
  setRuleDecision,
} from '../../src/app/state/decisions'
import {
  contentFingerprint,
  createProjectId,
  trackRevision,
} from '../../src/app/state/project/content'
import {
  appendHistory,
  emptyHistory,
  HISTORY_CODES,
  HISTORY_LIMIT,
  translateHistory,
} from '../../src/app/state/project/history'
import { MAX_FILE_BYTES } from '../../src/app/state/project/input'
import {
  NOTICE_CODES,
  REFUSAL_CODES,
  translateNotice,
  translateRefusal,
} from '../../src/app/state/project/messages'
import { PROJECT_MIGRATIONS } from '../../src/app/state/project/migrations'
import {
  openProject,
  saveProject,
} from '../../src/app/state/project/projectFile'
import {
  findSchemaProblem,
  type Schema,
} from '../../src/app/state/project/schema'
import { createDownloadArtifacts } from '../../src/app/state/appState'
import {
  officialStatisticsDemoDictionaries,
  TARGET_LANGUAGES,
  validateCleaningPlan,
} from '../../src/core'
import { dictionaries } from '../../src/i18n'
import { METHODOLOGY_PRESETS, RULE_LIBRARY_VERSION } from '../../src/rules'
import { createMinimalXlsx } from '../fixtures/xlsx'
import { createSyntheticSpssSav } from '../fixtures/spssSav'
import { createSyntheticTaggedStataDta } from '../fixtures/stataDta'
import {
  BUILD,
  idOf,
  opened,
  options,
  outputs,
  sampleProject,
  savedText,
} from './projectFixture'

type Json = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const file = (): Json => JSON.parse(savedText()) as Json
const edited = (change: (document: Json) => void) => {
  const document = file()
  change(document)
  return JSON.stringify(document)
}
const refusal = (input: string | Uint8Array) => {
  const result = openProject(input, options)
  return result.ok ? 'opened' : result.reasons[0].code
}
const variableOf = (document: Json, name: string): Json =>
  document.variables.find((v: Json) => v.variable.name === name).variable
const withoutTime = (content: string) =>
  content.replace(/^.*(Generation timestamp|Horodatage de génération).*$/m, '')

describe('saving and opening a project', () => {
  it('gives back exactly what was saved', () => {
    const project = sampleProject()
    const result = opened(savedText(project))

    expect(result.source).toBe('project')
    expect(result.notices).toEqual([])
    // Properties left undefined in memory are absent from a file.
    expect(result.project).toEqual(JSON.parse(JSON.stringify(project)))
    expect(savedText(result.project)).toBe(savedText(project))
  })

  it('stores inputs only', () => {
    expect(Object.keys(file()).sort()).toEqual(
      [
        'appBuild',
        'createdAt',
        'format',
        'history',
        'importWarnings',
        'language',
        'nextVariableNumber',
        'record',
        'consistencyRules',
        'nextRuleNumber',
        'overrides',
        'project',
        'projectId',
        'removedDecisions',
        'revision',
        'ruleLibraryVersion',
        'schemaVersion',
        'variables',
      ].sort(),
    )
    expect(file().removedDecisions).toHaveLength(1)
    expect(file().ruleLibraryVersion).toBe(RULE_LIBRARY_VERSION)
  })

  it('names the file after the survey', () => {
    const result = saveProject(sampleProject(), BUILD)

    expect(result.ok && result.filename).toBe(
      'enqu-te-synth-tique.cleaning-project.json',
    )
  })

  it('gives the same plan and scripts, apart from the generation time', () => {
    const before = outputs(sampleProject())
    const after = outputs(opened(savedText()).project)

    expect(JSON.stringify(after.plan)).toBe(JSON.stringify(before.plan))
    TARGET_LANGUAGES.forEach((target) => {
      const script = after.scripts[target]!.content
      const time = /^.*Horodatage de génération.*$/gm

      expect(script.match(time)).toHaveLength(1)
      expect(withoutTime(script)).toBe(
        withoutTime(before.scripts[target]!.content),
      )
      expect(script).toContain('Révision du projet : 7')
    })
  })

  it('gives the same summary', () => {
    const summary = (project: ReturnType<typeof sampleProject>) => {
      const { plan, selection } = outputs(project)

      return createDownloadArtifacts(
        project.project,
        project.decisions.variables.map(({ variable }) => variable),
        plan,
        validateCleaningPlan(plan!),
        {},
        project.language,
        {
          ...selection,
          context: {},
          removed: project.decisions.removed,
        },
        BUILD,
      ).map(({ content }) => content)
    }

    expect(summary(opened(savedText()).project)).toEqual(
      summary(sampleProject()),
    )
  })

  it('reads bytes, with or without a byte order mark', () => {
    const bytes = new TextEncoder().encode(savedText())

    expect(opened(bytes).project.revision).toBe(7)
    expect(opened(new Uint8Array([0xef, 0xbb, 0xbf, ...bytes])).source).toBe(
      'project',
    )
  })

  it('keeps projects made from every importer', () => {
    const results = [
      importDemoDictionary(),
      importExcelDictionaryBytes(createMinimalXlsx()),
      importSpssSavMetadataBytes(createSyntheticSpssSav()),
      importStataDtaMetadataBytes(createSyntheticTaggedStataDta()),
      ...['household', 'minimal'].map((name) =>
        importDdiXmlDictionaryText(
          readFileSync(
            `tests/fixtures/dictionaries/ddi-${name}-codebook.xml`,
            'utf8',
          ),
        ),
      ),
      importDdiXmlDictionaryText(
        readFileSync(
          'tests/fixtures/dictionaries/ddi-edge-cases-codebook.xml',
          'utf8',
        ),
      ),
    ]
    const variables = [
      ...results.map((result) => ({
        variables: result.variables,
        warnings: result.warnings,
      })),
      ...officialStatisticsDemoDictionaries.map((demo) => ({
        variables: importCsvDictionaryText(demo.csv).variables,
        warnings: [],
      })),
    ]

    variables.forEach(({ variables, warnings }) => {
      const project = {
        ...sampleProject(),
        decisions: importVariables(createDecisionState(), variables),
        importWarnings: warnings,
      }

      expect(opened(savedText(project)).project).toEqual(
        JSON.parse(JSON.stringify(project)),
      )
    })
  })

  it.each(['constructor', 'prototype', '__proto__'])(
    'keeps a dictionary column named %s, in the project and in the plan',
    (column) => {
      const project = sampleProject()
      const imported = importCsvDictionaryText(
        `variable_name,variable_label,data_type,${column}\nage,Age,count,kept`,
      )
      project.decisions = importVariables(
        createDecisionState(),
        imported.variables,
      )
      const source = project.decisions.variables[0].variable.sourceMetadata!
      const plan = JSON.stringify(outputs(project).plan)

      expect(Object.keys(source.originalColumns!)).toContain(column)
      const again = opened(savedText(project)).project
      const restored = again.decisions.variables[0].variable.sourceMetadata!
      expect(Object.entries(restored.originalColumns!)).toEqual(
        Object.entries(source.originalColumns!),
      )
      expect(Object.entries(restored.unmappedColumns!)).toEqual([
        [column, 'kept'],
      ])
      expect(JSON.stringify(outputs(again).plan)).toBe(plan)
      expect(opened(plan).source).toBe('plan')
      expect(({} as Record<string, unknown>).kept).toBeUndefined()
    },
  )

  it('refuses a column given twice', () => {
    expect(
      refusal(
        edited((d) => {
          const columns = variableOf(d, 'age').sourceMetadata.originalColumns
          columns.push(columns[0])
        }),
      ),
    ).toBe('duplicate_id')
  })
})

describe('revisions', () => {
  const content = sampleProject()
  const mark = {
    revision: 7,
    contentFingerprint: contentFingerprint(content),
  }

  it('stays when nothing that reaches an output changes', () => {
    const same = [
      opened(savedText()).project,
      { ...content, history: emptyHistory(), importWarnings: [] },
      {
        ...content,
        decisions: { ...content.decisions, nextVariableNumber: 99 },
      },
    ]

    same.forEach((next) => {
      expect(trackRevision(mark, contentFingerprint(next))).toBe(mark)
    })
  })

  it('rises with each change of content', () => {
    const changes = [
      { ...content, language: 'en' as const },
      { ...content, project: { ...content.project, notes: 'x' } },
      {
        ...content,
        decisions: setRuleDecision(
          content.decisions,
          idOf(content.decisions, 'age'),
          'outlier_mad_flag',
          undefined,
        ),
      },
    ]

    changes.forEach((next) => {
      expect(trackRevision(mark, contentFingerprint(next)).revision).toBe(8)
    })
  })

  // Two people, or one person twice, may edit the same saved revision.
  it('tells apart two contents that reach the same number', () => {
    const [first, second] = ['first', 'second'].map((notes) =>
      trackRevision(
        mark,
        contentFingerprint({
          ...content,
          project: { ...content.project, notes },
        }),
      ),
    )

    expect(first.revision).toBe(second.revision)
    expect(first.contentFingerprint).not.toBe(second.contentFingerprint)
  })

  it('makes random version 4 project IDs', () => {
    const ids = [createProjectId(), createProjectId()]

    expect(ids[0]).not.toBe(ids[1])
    ids.forEach((id) =>
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      ),
    )
  })
})

describe('refusals', () => {
  it.each([
    ['not_json', '{"format":'],
    ['not_json', ''],
    ['not_a_project', '[]'],
    ['not_a_project', '"text"'],
    ['not_a_project', '{}'],
    ['too_large', ' '.repeat(MAX_FILE_BYTES + 1)],
    ['too_deep', '['.repeat(100_000)],
  ])('%s', (code, input) => {
    expect(refusal(input)).toBe(code)
  })

  it('wrong encodings', () => {
    const utf16 = new Uint8Array(Buffer.from(`\ufeff${savedText()}`, 'utf16le'))
    const latin1 = new Uint8Array(Buffer.from(savedText(), 'latin1'))

    expect(refusal(utf16)).toBe('bad_encoding')
    expect(refusal(latin1)).toBe('bad_encoding')
  })

  it('the size is checked before the content', () => {
    expect(refusal(new Uint8Array(MAX_FILE_BYTES + 1))).toBe('too_large')
    // Fewer characters than the limit, more bytes.
    expect(refusal('é'.repeat(MAX_FILE_BYTES / 2 + 1))).toBe('too_large')
  })

  it.each(['__proto__', 'constructor', 'prototype'])('the key %s', (key) => {
    const text = savedText().replace(
      '"overrides": {',
      `"overrides": {"${key}": {},`,
    )

    expect(text).toContain(`"${key}"`)
    expect(refusal(text)).toBe('forbidden_key')
    // In a plan, only a dictionary column may carry such a name.
    const plan = readFileSync(
      'tests/fixtures/cleaning-plan-v0.9.0.json',
      'utf8',
    ).replace('"metadata": {', `"metadata": {"${key}": "x",`)

    expect(refusal(plan)).toBe('forbidden_key')
  })

  it('numbers that are not finite', () => {
    expect(
      refusal(savedText().replace('"revision": 7', '"revision": 1e999')),
    ).toBe('non_finite_number')
  })

  it.each<[string, string, (d: Json) => void]>([
    ['newer_version', 'newer schema', (d) => (d.schemaVersion = 3)],
    ['unsupported_version', 'older schema', (d) => (d.schemaVersion = 0)],
    ['invalid_structure', 'no version', (d) => delete d.schemaVersion],
    ['invalid_structure', 'unknown field', (d) => (d.plan = {})],
    [
      'invalid_structure',
      'unknown variable field',
      (d) => (d.variables[0].variable.extra = 1),
    ],
    ['invalid_structure', 'wrong type', (d) => (d.revision = '7')],
    [
      'invalid_structure',
      'unknown preset',
      (d) => (d.project.methodologyPreset = 'everything'),
    ],
    [
      'invalid_structure',
      'unknown role',
      (d) => (d.variables[0].variable.role = 'boss'),
    ],
    [
      'invalid_structure',
      'long text',
      (d) => (d.project.surveyName = 'x'.repeat(1001)),
    ],
    [
      'invalid_structure',
      'line break in the survey name',
      (d) => (d.project.surveyName = 'a\nb'),
    ],
    ['invalid_structure', 'bad project ID', (d) => (d.projectId = '../../x')],
    [
      'invalid_structure',
      'markup as a rule ID',
      (d) => (d.overrides.v1 = { '<img src=x>': 'selected' }),
    ],
    [
      'invalid_date',
      'impossible date',
      (d) => (d.createdAt = '2027-02-30T00:00:00.000Z'),
    ],
    [
      'invalid_date',
      'impossible history date',
      (d) => (d.history.entries[0].at = '2027-13-01T00:00:00.000Z'),
    ],
    [
      'duplicate_id',
      'two variables with one ID',
      (d) => (d.variables[1].id = d.variables[0].id),
    ],
    [
      'inconsistent_ids',
      'decisions on no variable',
      (d) => (d.overrides.v999 = { outlier_mad_flag: 'selected' }),
    ],
    [
      'inconsistent_ids',
      'an ID that would be given again',
      (d) => (d.nextVariableNumber = 2),
    ],
  ])('%s: %s', (code, _case, change) => {
    expect(refusal(edited(change))).toBe(code)
  })

  it('has text in both languages for every code', () => {
    for (const language of ['en', 'fr'] as const) {
      REFUSAL_CODES.forEach((code) => {
        expect(translateRefusal(language, { code })).not.toContain('project.')
      })
      NOTICE_CODES.forEach((code) => {
        expect(translateNotice(language, { code })).not.toContain('project.')
      })
      HISTORY_CODES.forEach((code) => {
        expect(dictionaries[language][`history.${code}`]).toBeTruthy()
      })
    }
  })
})

describe('duplicate names', () => {
  it('are opened as the app holds them, and give no script', () => {
    const result = opened(
      edited((d) => {
        variableOf(d, 'age').name = 'household_id'
      }),
    )

    expect(outputs(result.project).scripts).toEqual({})
  })
})

describe('migration', () => {
  // A made-up version 0, with another name for the language.
  const old = edited((d) => {
    d.schemaVersion = 0
    d.locale = d.language
    delete d.language
  })

  it('applies the step for each older version, then validates', () => {
    const result = openProject(old, {
      ...options,
      migrations: {
        ...PROJECT_MIGRATIONS,
        0: ({ locale, ...rest }) => ({ ...rest, language: locale }),
      },
    })

    expect(result.ok && result.project.language).toBe('fr')
  })

  it('refuses a step that fails or gives an invalid document', () => {
    const codes = [
      () => {
        throw new Error('broken')
      },
      (d: Json) => d,
    ].map((step) => {
      const result = openProject(old, {
        ...options,
        migrations: { ...PROJECT_MIGRATIONS, 0: step },
      })
      return result.ok ? 'opened' : result.reasons[0].code
    })

    expect(codes).toEqual(['unreadable', 'invalid_structure'])
  })
})

describe('build and rule library', () => {
  it('gives notices when either differs', () => {
    const result = opened(
      edited((d) => {
        d.ruleLibraryVersion = 'older'
      }),
      { ...options, build: '1.0.0' },
    )

    expect(result.notices.map(({ code }) => code)).toEqual([
      'app_build_differs',
      'rule_library_differs',
    ])
  })

  it('keeps and lists decisions on rules that no longer exist', () => {
    const text = edited((d) => {
      d.overrides.v1.retired_rule = 'selected'
      d.removedDecisions[0].ruleId = 'another_retired_rule'
    })
    const result = opened(text)

    expect(result.notices).toEqual([
      {
        code: 'unknown_rule_decision',
        params: {
          variable: 'household_id',
          ruleId: 'retired_rule',
          decision: 'selected',
        },
      },
      {
        code: 'unknown_rule_decision',
        params: {
          variable: 'gone',
          ruleId: 'another_retired_rule',
          decision: 'selected',
        },
      },
    ])
    expect(result.project.decisions.overrides.v1.retired_rule).toBe('selected')
    expect(savedText(result.project)).toContain('retired_rule')

    const { plan, selection } = outputs(result.project)
    expect(JSON.stringify(plan)).not.toContain('retired_rule')
    const summary = createDownloadArtifacts(
      result.project.project,
      [],
      plan,
      validateCleaningPlan(plan!),
      {},
      'en',
      { ...selection, context: {}, removed: [] },
    )[1].content
    expect(summary).toContain(
      'retired_rule (decision: selected): rule not in this version of the app',
    )
  })
})

describe('protections in a tampered file', () => {
  const imputationRules = JSON.parse(
    readFileSync('src/rules/config/default-rules.json', 'utf8'),
  ).filter((rule: Json) => rule.generatedStepType === 'imputation') as Json[]
  const protectedNames = [
    'household_id',
    'hours_worked', // structural missing
    'final_weight',
    'region',
    'cluster',
  ]
  const everyRuleSelected = (change: (d: Json) => void = () => {}) =>
    edited((d) => {
      const all = JSON.parse(
        readFileSync('src/rules/config/default-rules.json', 'utf8'),
      ) as Json[]
      d.variables.forEach(({ id }: Json) => {
        d.overrides[id] = Object.fromEntries(
          all.map((rule) => [rule.id, 'selected']),
        )
      })
      change(d)
    })
  const imputed = (text: string) =>
    outputs(opened(text).project)
      .plan!.steps.filter((step) => step.type === 'imputation')
      .flatMap((step) => step.variables)

  it('has imputation rules to try', () => {
    expect(imputationRules.length).toBeGreaterThan(3)
    expect(imputed(everyRuleSelected())).toContain('age')
  })

  it.each(METHODOLOGY_PRESETS)('protects under %s', (preset) => {
    const names = imputed(
      everyRuleSelected((d) => (d.project.methodologyPreset = preset)),
    )

    protectedNames.forEach((name) => expect(names).not.toContain(name))
  })

  it.each([
    ['role', 'weight'],
    ['role', 'stratum'],
    ['role', 'psu'],
    ['role', 'identifier'],
    ['type', 'weight'],
    ['type', 'identifier'],
    ['type', 'geographic_code'],
  ])('follows a %s changed to %s in the file', (field, value) => {
    const text = everyRuleSelected((d) => {
      variableOf(d, 'age')[field] = value
    })

    expect(imputed(text)).not.toContain('age')
  })
})

describe('hostile text in a file', () => {
  const MARK = 'INJECTED'
  const hostile = `x\n${MARK}_a\r\n${MARK}_b\r${MARK}_c\u2028${MARK}_d"; ${MARK}_e\n*/ ${MARK}_f \`'\\`

  function tamper(d: Json) {
    d.project.notes = hostile
    d.variables.forEach(({ variable }: Json) => {
      variable.label = hostile
      variable.userNotes = hostile
      variable.storageType = hostile
      variable.valueLabels = variable.valueLabels?.map((label: Json) => ({
        ...label,
        label: hostile,
      }))
      variable.declaredMissingCodes = variable.declaredMissingCodes?.map(
        (code: Json) => ({ ...code, label: hostile }),
      )
    })
    variableOf(d, 'region').valueLabels.push({ value: hostile, label: 'a' })
    variableOf(d, 'region').declaredMissingCodes = [
      { value: hostile, label: 'b', category: 'other' },
    ]
    variableOf(d, 'age').validRange = { min: hostile, max: hostile }
    variableOf(d, 'visits').skipPatternDependencies = [
      { sourceVariable: hostile, condition: hostile, description: hostile },
    ]
    variableOf(d, 'employed').structuralMissingRules = [
      {
        id: hostile,
        description: hostile,
        condition: hostile,
        dependsOn: [hostile],
      },
    ]
  }

  it.each(METHODOLOGY_PRESETS)('adds no line of code under %s', (preset) => {
    const { scripts } = outputs(
      opened(
        edited((d) => {
          d.project.methodologyPreset = preset
          tamper(d)
        }),
      ).project,
    )

    expect(Object.keys(scripts)).toHaveLength(4)
    Object.values(scripts).forEach((script) => {
      expect(script.content).not.toMatch(
        new RegExp(`(^|[\\r\\n\\u2028])[ \\t]*${MARK}`),
      )
    })
  })

  it('is not run when a name holds a line break', () => {
    const { scripts } = outputs(
      opened(
        edited((d) => {
          variableOf(d, 'age').name = `age\n${MARK}`
        }),
      ).project,
    )

    expect(scripts).toEqual({})
  })
})

describe('damaged files', () => {
  // A fixed sequence, so that a failure can be repeated.
  let state = 42
  const random = (limit: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state % limit
  }
  const replacements = [
    null,
    true,
    -1,
    0,
    1e12,
    '',
    'age',
    'weight',
    '__proto__',
    'a\nb',
    [],
    {},
    [null],
    { a: 1 },
  ]

  function mutate(document: Json): void {
    let node: Json = document

    for (;;) {
      const keys = Object.keys(node)
      const key = keys[random(keys.length)]

      if (key === undefined) {
        return
      }

      const child = node[key]

      if (child && typeof child === 'object' && random(4) > 0) {
        node = child
        continue
      }

      const action = random(3)

      if (action === 0) {
        delete node[key]
      } else if (action === 1 && Array.isArray(node)) {
        node.push(structuredClone(child))
      } else {
        node[key] = structuredClone(replacements[random(replacements.length)])
      }

      return
    }
  }

  it('are refused, or opened in a state that works', () => {
    const original = savedText()
    let openedCount = 0
    let refusedCount = 0

    for (let run = 0; run < 1500; run += 1) {
      let text: string

      if (run % 3 === 0) {
        const at = random(original.length)
        const junk = ['', '{', '}', '"', ',', '0', '\\', '\u0000'][random(8)]
        text = original.slice(0, at) + junk + original.slice(at + random(3))
      } else {
        const document = JSON.parse(original) as Json
        for (let count = random(3) + 1; count > 0; count -= 1) {
          mutate(document)
        }
        text = JSON.stringify(document)
      }

      const result = openProject(text, options)

      if (result.ok) {
        openedCount += 1
        outputs(result.project)
        expect(saveProject(result.project, BUILD).ok).toBe(true)
      } else {
        refusedCount += 1
        expect(result.reasons[0].code).not.toBe('unreadable')
      }
    }

    expect(openedCount).toBeGreaterThan(100)
    expect(refusedCount).toBeGreaterThan(100)
  })
})

describe('the published schemas', () => {
  const ajv = new Ajv2020({ allowUnionTypes: true })
  const schemas = [
    ['project', projectSchema, ajv.compile(projectSchema)],
    ['plan', planSchema, ajv.compile(planSchema)],
  ] as const
  const [, , validProject] = schemas[0]
  const [, , validPlan] = schemas[1]
  const agree = (
    value: unknown,
    schema: object,
    validate: (data: unknown) => boolean,
  ) => {
    const ours = findSchemaProblem(value, schema as Schema) === undefined

    expect(ours).toBe(validate(value))
    return ours
  }
  const v090 = () =>
    JSON.parse(
      readFileSync('tests/fixtures/cleaning-plan-v0.9.0.json', 'utf8'),
    ) as Json

  it('accept what the app writes, and the v0.9.0 plan', () => {
    expect(agree(file(), projectSchema, validProject)).toBe(true)
    expect(agree(v090(), planSchema, validPlan)).toBe(true)
    officialStatisticsDemoDictionaries.forEach((demo) => {
      const project = {
        ...sampleProject(),
        decisions: importVariables(
          createDecisionState(),
          importCsvDictionaryText(demo.csv).variables,
        ),
      }
      const plan = JSON.parse(JSON.stringify(outputs(project).plan)) as Json

      expect(
        agree(
          { ...plan, metadata: { ...plan.metadata, appBuild: BUILD } },
          planSchema,
          validPlan,
        ),
      ).toBe(true)
    })
  })

  it.each<[string, (d: Json) => void]>([
    ['an unknown field', (d) => (d.extra = 1)],
    ['a missing field', (d) => delete d.variables],
    ['a wrong type', (d) => (d.variables = {})],
    ['a fraction', (d) => (d.revision = 1.5)],
    ['zero', (d) => (d.revision = 0)],
    ['a large number', (d) => (d.nextVariableNumber = 1e10)],
    ['a repeated target', (d) => (d.project.targetLanguages = ['r', 'r'])],
    ['a wrong pattern', (d) => (d.variables[0].id = 'x1')],
    ['a wrong key', (d) => (d.overrides.x = {})],
    ['a wrong value', (d) => (d.overrides.v1 = { a: 'maybe' })],
    [
      'a long list',
      (d) => (d.history.entries = Array(501).fill(d.history.entries[0])),
    ],
    ['a long text', (d) => (d.project.surveyYear = 'x'.repeat(101))],
    ['a wrong constant', (d) => (d.format = 'other')],
  ])('both validators refuse %s', (_case, change) => {
    const document = file()
    change(document)

    expect(agree(document, projectSchema, validProject)).toBe(false)
  })

  it('both validators count characters, not code units', () => {
    const document = file()
    document.project.surveyYear = '𝒜'.repeat(100)

    expect(agree(document, projectSchema, validProject)).toBe(true)
  })

  it('refuse keywords the app does not check', () => {
    expect(() => findSchemaProblem(1, { format: 'date' })).toThrow('format')
  })

  it('share their definitions, but for how columns are written', () => {
    const { columns: planColumns, ...plan } = planSchema.$defs
    const { columns: projectColumns, ...project } = projectSchema.$defs

    expect(plan).toEqual(project)
    expect(planColumns.type).toBe('object')
    expect(projectColumns.type).toBe('array')
  })
})

describe('review history', () => {
  it('is bounded, and says how much it dropped', () => {
    let history = emptyHistory()

    for (let index = 0; index < HISTORY_LIMIT + 3; index += 1) {
      history = appendHistory(history, {
        at: '2027-01-02T09:00:00.000Z',
        revision: index + 1,
        code: 'variable_added',
        params: { variable: `x${index}` },
      })
    }

    expect(history.entries).toHaveLength(HISTORY_LIMIT)
    expect(history.dropped).toBe(3)
    expect(translateHistory('en', history)[0]).toBe(
      '3 older entries were dropped.',
    )
    expect(translateHistory('fr', history)[1]).toContain('Variable x3 ajoutée.')
    expect(
      opened(savedText({ ...sampleProject(), history })).project.history,
    ).toEqual(history)
  })
})
