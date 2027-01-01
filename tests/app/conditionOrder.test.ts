import { describe, expect, it } from 'vitest'
import { validateCleaningPlan } from '../../src/core'
import { buildPlan } from '../exec/harness'

// `tgt` is listed before `src`, whose declared code its condition must not see.
const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
  'tgt,Target,count,analysis,,,,,src == 1',
  'src,Source,nominal,analysis,1=Yes; 2=No,9=Not stated,,,',
].join('\n')

describe('missing-code declarations', () => {
  it('come before every step that reads a variable', () => {
    const types = buildPlan(dictionary, 'analysis_ready_imputation').steps.map(
      ({ type }) => type,
    )
    const lastDeclaration = types.lastIndexOf('missing_value_declaration')
    const firstReader = types.findIndex((type) =>
      /check|outlier|diagnosis|imputation/.test(type),
    )

    expect(lastDeclaration).toBeGreaterThanOrEqual(0)
    expect(lastDeclaration).toBeLessThan(firstReader)
  })

  it('are reported when a plan lacks or misplaces them', () => {
    const plan = buildPlan(dictionary)
    const codes = () =>
      validateCleaningPlan(plan).warnings.map(({ code }) => code)

    expect(codes()).not.toContain('undeclared_missing_codes')
    plan.steps = plan.steps.filter(
      ({ type }) => type !== 'missing_value_declaration',
    )
    expect(codes()).toContain('undeclared_missing_codes')
  })
})
