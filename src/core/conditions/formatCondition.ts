import { canonicalJson } from '../fingerprint'
import type { Comparator, Condition, Literal } from './condition'
import { parseCondition } from './parseCondition'

const SYMBOLS: Record<Comparator, string> = {
  eq: '==',
  ne: '!=',
  lt: '<',
  le: '<=',
  gt: '>',
  ge: '>=',
}

const literal = (value: Literal) =>
  typeof value === 'number'
    ? String(value)
    : value.includes('"')
      ? `'${value}'`
      : `"${value}"`

function format(condition: Condition): string {
  switch (condition.op) {
    case 'compare': {
      const { right } = condition
      return `${condition.variable} ${SYMBOLS[condition.comparator]} ${
        right.kind === 'variable' ? right.name : literal(right.value)
      }`
    }
    case 'in':
      return `${condition.variable} in (${condition.values.map(literal).join(', ')})`
    case 'between':
      return `${condition.variable} in ${condition.min}..${condition.max}`
    case 'is_missing':
      return `missing(${condition.variable})`
    case 'not':
      return condition.arg.op === 'is_missing'
        ? `not ${format(condition.arg)}`
        : `not (${format(condition.arg)})`
    default:
      return condition.args
        .map((arg) =>
          arg.op === 'and' || arg.op === 'or'
            ? `(${format(arg)})`
            : format(arg),
        )
        .join(` ${condition.op} `)
  }
}

function rename(condition: Condition, from: string, to: string): Condition {
  const name = (value: string) => (value === from ? to : value)

  switch (condition.op) {
    case 'not':
      return { ...condition, arg: rename(condition.arg, from, to) }
    case 'and':
    case 'or':
      return {
        ...condition,
        args: condition.args.map((arg) => rename(arg, from, to)),
      }
    case 'compare':
      return {
        ...condition,
        variable: name(condition.variable),
        right:
          condition.right.kind === 'variable'
            ? { kind: 'variable', name: name(condition.right.name) }
            : condition.right,
      }
    default:
      return { ...condition, variable: name(condition.variable) }
  }
}

/**
 * The same condition with a variable renamed, written from its parsed form.
 * Undefined when the text cannot be read, or the new name cannot be written in
 * a condition that reads back the same.
 */
export function renameInCondition(
  text: string,
  from: string,
  to: string,
): string | undefined {
  const parsed = parseCondition(text)

  if (!parsed) {
    return undefined
  }

  const wanted = rename(parsed, from, to)
  const written = format(wanted)
  const reread = parseCondition(written)

  return reread && canonicalJson(reread) === canonicalJson(wanted)
    ? written
    : undefined
}
