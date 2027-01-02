// No claim of support for syntax that has not been run, or for an example or a
// comment.
import { describe, expect, it } from 'vitest'
import { SUPPORT_STATUSES } from '../../src/core'
import { RENDERER_CAPABILITY_MATRIX } from '../../src/renderers'
import { loadDefaultRules } from '../../src/rules'
import { buildPlan } from '../exec/harness'

const claims = [
  ...loadDefaultRules().map((rule) => [rule.id, rule.rendererSupport] as const),
  ...Object.entries(RENDERER_CAPABILITY_MATRIX),
]

describe('support claims', () => {
  it('never says "supported" for SPSS or Stata', () => {
    for (const [name, support] of claims) {
      expect([name, support?.spss18?.status]).not.toContain('supported')
      expect([name, support?.stata14?.status]).not.toContain('supported')
    }
  })

  it('never says "supported" for an imputation or an audit log', () => {
    for (const [name, support] of claims) {
      if (/impute|imputation|audit_log|design_variable/.test(name)) {
        for (const { status } of Object.values(support ?? {})) {
          expect(status, name).not.toMatch(/^(partially_)?supported$/)
        }
      }
    }
  })

  it('does not deny checks that are written', () => {
    const support = Object.fromEntries(claims)

    for (const id of [
      'structural_missingness_check',
      'skip_pattern_check',
      'duplicate_identifier_check',
    ]) {
      expect(support[id]?.r?.status).not.toBe('unsupported')
    }
  })

  it('only adds status values, so old plans still read', () => {
    expect(SUPPORT_STATUSES).toEqual(
      expect.arrayContaining([
        'supported',
        'partially_supported',
        'unsupported',
        'generated',
        'example',
        'comment_only',
      ]),
    )
  })

  it('exports the same claims in the plan', () => {
    const plan = buildPlan(
      'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max\nage,Age,count,analysis,,,0,120',
    )

    expect(plan.capabilityMatrix.range_check?.spss18?.status).toBe('generated')
    expect(
      plan.steps.find(({ type }) => type === 'range_check')?.rendererSupport
        .stata14?.status,
    ).toBe('generated')
  })
})
