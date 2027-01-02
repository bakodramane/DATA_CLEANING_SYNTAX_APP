// F12: in a person-level file, a repeated household identifier is expected.
import { describe, expect, it } from 'vitest'
import { buildPlan } from '../exec/harness'

const dictionary = [
  'variable_name,variable_label,data_type,role',
  'household_id,Household,identifier,identifier',
  'person_id,Person,identifier,identifier',
].join('\n')

describe('F12: duplicate checks without a chosen key', () => {
  it('does not check household_id alone for duplicates', () => {
    const duplicateChecks = buildPlan(dictionary).steps.filter(
      (step) =>
        step.type === 'duplicate_id_check' &&
        step.parameters.checkDuplicates !== false,
    )

    expect(duplicateChecks.map(({ variables }) => variables)).toEqual([])
  })
})
