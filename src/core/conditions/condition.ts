// The typed condition model. It is derived from the condition text every time it
// is needed and is never stored in the plan, so the two cannot disagree.

export type Comparator = 'eq' | 'ne' | 'lt' | 'le' | 'gt' | 'ge'

export type Literal = number | string

export type Operand =
  | { kind: 'literal'; value: Literal }
  | { kind: 'variable'; name: string }

export type Condition =
  | { op: 'compare'; comparator: Comparator; variable: string; right: Operand }
  | { op: 'in'; variable: string; values: Literal[] }
  | { op: 'between'; variable: string; min: number; max: number }
  | { op: 'is_missing'; variable: string }
  | { op: 'not'; arg: Condition }
  | { op: 'and'; args: Condition[] }
  | { op: 'or'; args: Condition[] }

/**
 * Variables whose own missing values leave the condition unanswered. A variable
 * used only inside a missing test does not count.
 */
export function missingnessVariables(condition: Condition): string[] {
  switch (condition.op) {
    case 'is_missing':
      return []
    case 'not':
      return missingnessVariables(condition.arg)
    case 'and':
    case 'or':
      return [...new Set(condition.args.flatMap(missingnessVariables))]
    case 'compare':
      return [
        ...new Set([
          condition.variable,
          ...(condition.right.kind === 'variable'
            ? [condition.right.name]
            : []),
        ]),
      ]
    default:
      return [condition.variable]
  }
}

export function conditionVariables(condition: Condition): string[] {
  switch (condition.op) {
    case 'not':
      return conditionVariables(condition.arg)
    case 'and':
    case 'or':
      return [...new Set(condition.args.flatMap(conditionVariables))]
    case 'is_missing':
      return [condition.variable]
    default:
      return missingnessVariables(condition)
  }
}
