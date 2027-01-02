// The file R writes, from the script the app renders for a saved project, is
// imported, kept in the project file and read again.
import { expect, it } from 'vitest'
import {
  createInitialProjectMetadata,
  importCsvDictionaryText,
} from '../../src/app/state/appState'
import {
  createDecisionState,
  importVariables,
  saveConsistencyRule,
  setKeyVariable,
} from '../../src/app/state/decisions'
import { emptyHistory } from '../../src/app/state/project/history'
import {
  openProject,
  saveProject,
  type SavedProject,
} from '../../src/app/state/project/projectFile'
import {
  fitResults,
  readResultsFile,
  resultsTarget,
  scriptLanguage,
} from '../../src/app/state/results/results'
import { dictionary, record, rows } from './agriculture'
import { runResults } from './results'

function project(projectId: string): SavedProject {
  let decisions = importVariables(
    createDecisionState(),
    importCsvDictionaryText(dictionary).variables,
  )

  for (const name of record.key) {
    const entry = decisions.variables.find(
      ({ variable }) => variable.name === name,
    )!
    decisions = setKeyVariable(decisions, entry.id, true)
  }

  for (const rule of record.rules) {
    decisions = saveConsistencyRule(decisions, rule).state
  }

  return {
    projectId,
    revision: 4,
    createdAt: '2027-01-02T09:00:00.000Z',
    language: 'en',
    project: {
      ...createInitialProjectMetadata(),
      surveyName: 'Synthetic agriculture',
      methodologyPreset: 'basic_validation',
    },
    decisions,
    importWarnings: [],
    history: emptyHistory(),
  }
}

it('imports the counts of the agricultural example', async () => {
  const own = project('3f1c2a90-5b7d-4c21-9a6e-0d5b8f4e2c11')
  const other = project('0b7a4f52-2f55-4b3e-8a0a-1a2b3c4d5e6f')
  const run = await runResults(resultsTarget(own, own).plan!, rows)
  const read = readResultsFile(new TextEncoder().encode(run.text))

  expect('refusal' in read ? read.refusal : undefined).toBeUndefined()

  if ('refusal' in read) {
    return
  }

  const { document } = read
  expect(fitResults(document, resultsTarget(own, own))).toBeUndefined()
  expect(document.checks).toContainEqual(
    expect.objectContaining({
      stepId: 'step_rule_r1',
      eligible: 80,
      flagged: 4,
      notApplicable: 15,
      missingInformation: 5,
    }),
  )
  expect(fitResults(document, resultsTarget(other, other))?.code).toBe(
    'results_other_project',
  )

  const french: SavedProject = { ...own, revision: 5, language: 'fr' }
  expect(fitResults(document, resultsTarget(french, french))).toBeUndefined()
  expect(scriptLanguage(document, french)).toBe('en')

  const saved = saveProject({ ...own, results: document })
  expect(saved.ok).toBe(true)

  if (saved.ok) {
    const opened = openProject(saved.content, {
      language: 'en',
      newProjectId: other.projectId,
    })
    expect(opened.ok && opened.project.results).toEqual(document)
    expect(
      opened.ok &&
        fitResults(
          opened.project.results!,
          resultsTarget(opened.project, opened.project),
        ),
    ).toBeUndefined()
  }
})
