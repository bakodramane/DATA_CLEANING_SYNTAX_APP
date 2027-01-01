import type { SurveyVariable } from '../../src/core'
import type { Row } from './harness'

// Deterministic synthetic records built from dictionary metadata only.
export function syntheticRows(variables: SurveyVariable[], count = 80): Row[] {
  let state = 20270101
  const random = () => {
    // Linear congruential generator: the same file on every run.
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
  const integer = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1))

  function value(variable: SurveyVariable, row: number): Row[string] {
    const design = ['weight', 'stratum', 'psu'].includes(variable.role)

    if (variable.type === 'identifier' && !design) {
      // One repeated and one blank identifier.
      return row === 1 ? 1 : row === 2 ? null : row + 1
    }

    if (variable.type === 'weight') {
      return integer(100, 300) / 100
    }

    if (design) {
      return integer(1, 4)
    }

    const draw = random()
    const codes = variable.declaredMissingCodes ?? []

    if (draw < 0.1) {
      return null
    }

    if (draw < 0.18 && codes.length > 0) {
      return codes[integer(0, codes.length - 1)].value as number
    }

    const labels = variable.valueLabels ?? []

    if (labels.length > 0) {
      return labels[integer(0, labels.length - 1)].value as number
    }

    const min = Number(variable.validRange?.min ?? 0)
    const max = Number(variable.validRange?.max ?? min + 1000)

    // A few values below the documented minimum, so range checks have work.
    return draw > 0.97 ? min - 5 : integer(min, max)
  }

  return Array.from({ length: count }, (_, row) =>
    Object.fromEntries(
      variables.map((variable) => [variable.name, value(variable, row)]),
    ),
  )
}
