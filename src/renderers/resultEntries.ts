// The entries of a results file: one for each check of the plan, and for a
// duplicate check one more for its missing-identifier flag. The script writes
// them and the importer reads them, both through these functions.
import type { CleaningPlan, CleaningStep } from '../core'
import { stepChecks, type PlannedCheck } from './coverage'

export type ResultMeasure = 'flag' | 'duplicate' | 'missing_identifier'

export interface ResultEntry extends PlannedCheck {
  measure: ResultMeasure
}

export interface PlannedResult extends ResultEntry {
  step: CleaningStep
  /** The position of the check in the script's coverage. */
  check: number
}

function measures(step: CleaningStep): ResultMeasure[] {
  if (step.type !== 'duplicate_id_check') {
    return ['flag']
  }

  return step.parameters.checkDuplicates === false
    ? ['missing_identifier']
    : ['duplicate', 'missing_identifier']
}

export function resultEntries(plan: CleaningPlan): PlannedResult[] {
  return plan.steps
    .flatMap((step) => stepChecks(step).map((check) => ({ step, check })))
    .flatMap(({ step, check }, index) =>
      measures(step).map((measure) => ({
        ...check,
        measure,
        step,
        check: index,
      })),
    )
}

/** What tells one entry of a results file from another. */
export function resultKey({
  stepId,
  variables,
  measure,
}: Pick<ResultEntry, 'stepId' | 'variables' | 'measure'>): string {
  return JSON.stringify([stepId, variables, measure])
}
