// Checks a value against the published JSON Schemas. Only the keywords those
// schemas use are supported, and any other keyword is an error, so that a
// schema cannot ask for a check that is not made. No code is generated.

export type Schema = Record<string, unknown>

export interface SchemaProblem {
  path: string
  keyword: string
}

const KEYWORDS = new Set(
  '$schema $defs $ref title type const enum properties required additionalProperties propertyNames maxProperties items minItems maxItems uniqueItems maxLength pattern minimum maximum'.split(
    ' ',
  ),
)

/** The first way in which the value breaks the schema, if any. */
export function findSchemaProblem(
  value: unknown,
  root: Schema,
): SchemaProblem | undefined {
  const defs = (root.$defs ?? {}) as Record<string, Schema>
  const patterns = new Map<string, RegExp>()
  const matches = (pattern: string, text: string) => {
    let compiled = patterns.get(pattern)

    if (!compiled) {
      compiled = new RegExp(pattern, 'u')
      patterns.set(pattern, compiled)
    }

    return compiled.test(text)
  }

  function check(
    item: unknown,
    schema: Schema,
    path: string,
  ): SchemaProblem | undefined {
    const fail = (keyword: string) => ({ path: path || '/', keyword })
    const unsupported = Object.keys(schema).find((key) => !KEYWORDS.has(key))

    if (unsupported) {
      throw new Error(`Unsupported schema keyword: ${unsupported}`)
    }

    if (typeof schema.$ref === 'string') {
      return check(item, defs[schema.$ref.replace('#/$defs/', '')], path)
    }

    if (schema.type !== undefined && !hasType(item, schema.type)) {
      return fail('type')
    }

    if ('const' in schema && item !== schema.const) {
      return fail('const')
    }

    if (Array.isArray(schema.enum) && !schema.enum.includes(item)) {
      return fail('enum')
    }

    if (typeof item === 'string') {
      // Lengths are counted in characters, as JSON Schema does.
      if (
        typeof schema.maxLength === 'number' &&
        item.length > schema.maxLength &&
        [...item].length > schema.maxLength
      ) {
        return fail('maxLength')
      }

      if (
        typeof schema.pattern === 'string' &&
        !matches(schema.pattern, item)
      ) {
        return fail('pattern')
      }
    }

    if (typeof item === 'number') {
      if (typeof schema.minimum === 'number' && item < schema.minimum) {
        return fail('minimum')
      }

      if (typeof schema.maximum === 'number' && item > schema.maximum) {
        return fail('maximum')
      }
    }

    if (Array.isArray(item)) {
      if (
        typeof schema.minItems === 'number' &&
        item.length < schema.minItems
      ) {
        return fail('minItems')
      }

      if (
        typeof schema.maxItems === 'number' &&
        item.length > schema.maxItems
      ) {
        return fail('maxItems')
      }

      // Used for lists of plain values only.
      if (schema.uniqueItems === true && new Set(item).size !== item.length) {
        return fail('uniqueItems')
      }

      if (schema.items) {
        for (let index = 0; index < item.length; index += 1) {
          const problem = check(
            item[index],
            schema.items as Schema,
            `${path}/${index}`,
          )

          if (problem) {
            return problem
          }
        }
      }
    } else if (item !== null && typeof item === 'object') {
      return checkObject(item as Record<string, unknown>, schema, path)
    }

    return undefined
  }

  function checkObject(
    item: Record<string, unknown>,
    schema: Schema,
    path: string,
  ): SchemaProblem | undefined {
    const keys = Object.keys(item)
    const properties = (schema.properties ?? {}) as Record<string, Schema>
    const missing = ((schema.required ?? []) as string[]).find(
      (key) => !Object.hasOwn(item, key),
    )

    if (missing) {
      return { path: `${path}/${missing}`, keyword: 'required' }
    }

    if (
      typeof schema.maxProperties === 'number' &&
      keys.length > schema.maxProperties
    ) {
      return { path: path || '/', keyword: 'maxProperties' }
    }

    for (const key of keys) {
      const child = `${path}/${key}`
      const names = schema.propertyNames as Schema | undefined

      if (names && check(key, names, child)) {
        return { path: child, keyword: 'propertyNames' }
      }

      if (Object.hasOwn(properties, key)) {
        const problem = check(item[key], properties[key], child)

        if (problem) {
          return problem
        }
      } else if (schema.additionalProperties === false) {
        return { path: child, keyword: 'additionalProperties' }
      } else if (typeof schema.additionalProperties === 'object') {
        const problem = check(
          item[key],
          schema.additionalProperties as Schema,
          child,
        )

        if (problem) {
          return problem
        }
      }
    }

    return undefined
  }

  return check(value, root, '')
}

function hasType(value: unknown, type: unknown): boolean {
  const actual =
    value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value

  return (Array.isArray(type) ? type : [type]).some((expected) =>
    expected === 'integer' ? Number.isInteger(value) : expected === actual,
  )
}
