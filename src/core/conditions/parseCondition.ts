import type { Comparator, Condition, Literal, Operand } from './condition'

// Parses the whole text or rejects it. Nothing is guessed or partly accepted.
//
//   expression := term (("or" | "||" | "|") term)*
//   term       := factor (("and" | "&&" | "&") factor)*
//   factor     := ("not" | "!") (group | missing-call) | group | missing-call
//               | name predicate
//   predicate  := comparator (value | name)
//               | ["not"] "in" (number ".." number | list)
//               | ["is"] ["not"] "missing"
//
// A negation must be followed by a bracket or missing(...), because "!x == 1"
// does not mean the same in all four languages.

interface Token {
  type: 'number' | 'text' | 'word' | 'symbol'
  value: string
}

const TOKEN =
  /\s*(?:(-?\d+(?:\.\d+)?)|"([^"]*)"|'([^']*)'|([A-Za-z_][A-Za-z0-9_]*)|(\.\.|==|!=|<>|<=|>=|&&|\|\||[=<>!&|(),[\]{}]))/y

const COMPARATORS: Record<string, Comparator> = {
  '==': 'eq',
  '=': 'eq',
  '!=': 'ne',
  '<>': 'ne',
  '<': 'lt',
  '<=': 'le',
  '>': 'gt',
  '>=': 'ge',
}

const CLOSING: Record<string, string> = { '(': ')', '[': ']', '{': '}' }

class NotSupported extends Error {}

function tokenize(text: string): Token[] {
  const source = text.trim()
  const tokens: Token[] = []
  TOKEN.lastIndex = 0

  while (TOKEN.lastIndex < source.length) {
    const match = TOKEN.exec(source)

    if (!match) {
      throw new NotSupported()
    }

    const [, number, doubleQuoted, singleQuoted, word, symbol] = match

    if (number !== undefined) {
      tokens.push({ type: 'number', value: number })
    } else if (word !== undefined) {
      tokens.push({ type: 'word', value: word })
    } else if (symbol !== undefined) {
      tokens.push({ type: 'symbol', value: symbol })
    } else {
      tokens.push({ type: 'text', value: doubleQuoted ?? singleQuoted })
    }
  }

  return tokens
}

export function parseCondition(text: string): Condition | undefined {
  let position = 0
  let depth = 0
  let tokens: Token[]

  const peek = () => tokens[position]
  const isWord = (word: string, token = peek()) =>
    token?.type === 'word' && token.value.toLowerCase() === word
  const isSymbol = (symbol: string, token = peek()) =>
    token?.type === 'symbol' && token.value === symbol
  const next = () => {
    const token = tokens[position++]

    if (!token) {
      throw new NotSupported()
    }

    return token
  }
  const expect = (symbol: string) => {
    if (!isSymbol(symbol, next())) {
      throw new NotSupported()
    }
  }

  function chain(
    op: 'and' | 'or',
    symbols: string[],
    operand: () => Condition,
  ): Condition {
    const args = [operand()]

    while (isWord(op) || symbols.some((symbol) => isSymbol(symbol))) {
      position += 1
      args.push(operand())
    }

    return args.length === 1 ? args[0] : { op, args }
  }

  const expression = (): Condition =>
    chain('or', ['||', '|'], () => chain('and', ['&&', '&'], factor))

  function factor(): Condition {
    // A limit on nesting keeps hostile text from exhausting the stack.
    if (++depth > 50) {
      throw new NotSupported()
    }

    const result = unguardedFactor()
    depth -= 1
    return result
  }

  function unguardedFactor(): Condition {
    if (isWord('not') || isSymbol('!')) {
      position += 1

      if (!isSymbol('(') && !startsMissingCall()) {
        throw new NotSupported()
      }

      return { op: 'not', arg: factor() }
    }

    if (isSymbol('(')) {
      position += 1
      const inner = expression()
      expect(')')
      return inner
    }

    if (startsMissingCall()) {
      position += 2
      const variable = name()
      expect(')')
      return { op: 'is_missing', variable }
    }

    return predicate(name())
  }

  function startsMissingCall(): boolean {
    return isWord('missing') && isSymbol('(', tokens[position + 1])
  }

  function name(): string {
    const token = next()

    if (token.type !== 'word') {
      throw new NotSupported()
    }

    return token.value
  }

  function predicate(variable: string): Condition {
    const token = next()

    if (token.type === 'symbol' && token.value in COMPARATORS) {
      return {
        op: 'compare',
        comparator: COMPARATORS[token.value],
        variable,
        right: operand(),
      }
    }

    position -= 1
    const isForm = isWord('is')

    if (isForm) {
      position += 1
    }

    const negated = isWord('not')

    if (negated) {
      position += 1
    }

    let result: Condition

    if (isWord('missing')) {
      position += 1
      result = { op: 'is_missing', variable }
    } else if (!isForm && isWord('in')) {
      position += 1
      result = membership(variable)
    } else {
      throw new NotSupported()
    }

    return negated ? { op: 'not', arg: result } : result
  }

  function membership(variable: string): Condition {
    if (peek()?.type === 'number') {
      const min = Number(next().value)
      expect('..')
      const max = next()

      if (max.type !== 'number' || Number(max.value) < min) {
        throw new NotSupported()
      }

      return { op: 'between', variable, min, max: Number(max.value) }
    }

    if (isWord('c')) {
      position += 1
    }

    const opening = next()
    const closing = opening.type === 'symbol' ? CLOSING[opening.value] : ''

    if (!closing) {
      throw new NotSupported()
    }

    const values = [literal()]

    while (isSymbol(',')) {
      position += 1
      values.push(literal())
    }

    expect(closing)
    return { op: 'in', variable, values }
  }

  function literal(): Literal {
    const token = next()

    if (token.type === 'number') {
      return Number(token.value)
    }

    if (token.type === 'text') {
      return token.value
    }

    throw new NotSupported()
  }

  function operand(): Operand {
    return peek()?.type === 'word'
      ? { kind: 'variable', name: name() }
      : { kind: 'literal', value: literal() }
  }

  try {
    tokens = tokenize(text)
    const result = expression()
    return position === tokens.length ? result : undefined
  } catch (error) {
    if (error instanceof NotSupported) {
      return undefined
    }

    throw error
  }
}
