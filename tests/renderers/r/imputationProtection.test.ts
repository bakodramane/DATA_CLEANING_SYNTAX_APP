import { describe, expect, it } from 'vitest'
import { renderRScript } from '../../../src/renderers/r'
import { createHouseholdGoldenPlan } from '../rendererTestFixture'

describe('R imputation protections', () => {
  it('leaves a requested weight out and says so in English and French', () => {
    const plan = createHouseholdGoldenPlan()
    plan.steps.find(({ type }) => type === 'imputation')!.variables = [
      'weight',
      'income',
    ]
    const english = renderRScript(plan).content
    const french = renderRScript(plan, { language: 'fr' }).content

    expect(english).not.toContain('mice_methods["weight"]')
    expect(english).toContain(
      'Design variable "weight" was excluded from imputation.',
    )
    expect(french).toContain(
      `La variable de plan de sondage "weight" a été exclue de l'imputation.`,
    )
    expect(french).toContain('Seule cette copie est convertie')
  })
})
