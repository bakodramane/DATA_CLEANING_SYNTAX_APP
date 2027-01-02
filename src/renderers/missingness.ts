// When a value is missing, in each language. Every expression here is true or
// false, never a language's own "missing", so the flag rule does not depend on
// how a language treats missing values (docs/semantics.md).
import { valueKind, type SurveyVariable, type TargetLanguage } from '../core'
import { rendererComment, type LanguageCode } from '../i18n'
import type { OutputNames } from './outputNames'
import { quotePythonString } from './python/helpers'
import { rVariableReference } from './r/helpers'
import { quoteSpssString } from './spss/helpers'
import { quoteStataExpression } from './stata/helpers'

export interface MissingTests {
  /** Missing, blank text or (where the value is kept) a declared code. */
  missing: (name: string) => string
  present: (name: string) => string
  /** Name of the R or Python function that tests a column for missing. */
  helper: () => string
  /** Lines the script needs before its steps. */
  preamble: () => string[]
}

interface Options {
  variables: ReadonlyMap<string, SurveyVariable>
  names: OutputNames
  language: LanguageCode
  dataFrameName?: string
  warnings?: string[]
}

function textCodes(variable: SurveyVariable | undefined): string[] {
  return (variable?.declaredMissingCodes ?? []).flatMap(({ value }) =>
    typeof value === 'string' ? [value] : [],
  )
}

/** What the plan says a column holds; undefined when it does not say. */
export function isTextColumn(
  variable: SurveyVariable | undefined,
): boolean | undefined {
  const kind = variable ? valueKind(variable) : 'either'

  if (kind === 'text' || kind === 'number') {
    return kind === 'text'
  }

  return textCodes(variable).length > 0 ? true : undefined
}

export function createMissingTests(
  target: TargetLanguage,
  options: Options,
): MissingTests {
  const { variables, names, dataFrameName = 'data' } = options
  const typeChecks = new Map<string, string[]>()
  let usesHelper = false
  const both = (missing: string, present: string) => ({ missing, present })

  function test(name: string): { missing: string; present: string } {
    const variable = variables.get(name)
    const isText = isTextColumn(variable)

    if (target === 'r' || target === 'python') {
      // Tested when the script runs, whatever the metadata says.
      usesHelper = true
      const helper = names.scratch('is_blank')
      const call =
        target === 'r'
          ? `${helper}(${rVariableReference(dataFrameName, name)})`
          : `${helper}(${dataFrameName}[${quotePythonString(name)}])`

      return both(call, `${target === 'r' ? '!' : '~'}${call}`)
    }

    const quote = target === 'spss18' ? quoteSpssString : quoteStataExpression

    if (target === 'spss18') {
      // SPSS keeps declared codes as values; for numbers MISSING() sees them.
      if (isText) {
        const blank = [
          `RTRIM(${name}) = ""`,
          ...textCodes(variable).map((code) => `${name} = ${quote(code)}`),
        ].join(' OR ')

        return both(`(${blank})`, `NOT (${blank})`)
      }

      if (isText === undefined) {
        const warning = `The dictionary does not say whether "${name}" is numeric or text; the SPSS syntax treats it as numeric.`

        if (options.warnings && !options.warnings.includes(warning)) {
          options.warnings.push(warning)
        }
      }

      return both(`MISSING(${name})`, `NOT MISSING(${name})`)
    }

    const blank = [
      `trim(${name}) == ""`,
      ...textCodes(variable).map((code) => `${name} == ${quote(code)}`),
    ].join(' | ')

    if (isText) {
      return both(`(${blank})`, `!(${blank})`)
    }

    if (isText === false) {
      return both(`missing(${name})`, `!missing(${name})`)
    }

    // trim() stops on a number, so the type is looked up when the script runs.
    const macro = names.forData('stata_missing', name)
    typeChecks.set(name, [
      `local ${macro} "missing(${name})"`,
      `capture confirm string variable ${name}`,
      'if _rc == 0 {',
      `    local ${macro} \`"${blank}"'`,
      '}',
    ])

    return both(`(\`${macro}')`, `!(\`${macro}')`)
  }

  return {
    helper: () => {
      usesHelper = true
      return names.scratch('is_blank')
    },
    missing: (name) => test(name).missing,
    present: (name) => test(name).present,
    preamble: () => {
      const comment = rendererComment(
        options.language,
        'comment.blankIsMissing',
      )

      if (target === 'r' && usesHelper) {
        return [
          `# ${comment}`,
          `${names.scratch('is_blank')} <- function(x) {`,
          '  if (is.numeric(x)) {',
          '    is.na(x)',
          '  } else {',
          '    is.na(x) | !nzchar(trimws(as.character(x)))',
          '  }',
          '}',
        ]
      }

      if (target === 'python' && usesHelper) {
        return [
          `# ${comment}`,
          `def ${names.scratch('is_blank')}(series):`,
          '    blank = series.isna()',
          '    if not pd.api.types.is_numeric_dtype(series):',
          '        blank = blank | series.astype(str).str.strip().eq("")',
          '    return blank',
        ]
      }

      return typeChecks.size > 0
        ? [`* ${comment}`, ...[...typeChecks.values()].flat()]
        : []
    },
  }
}

/** Every part in brackets. */
export function joinTests(
  language: TargetLanguage,
  operator: 'and' | 'or',
  parts: string[],
): string {
  if (parts.length === 1) {
    return parts[0]
  }

  const symbol =
    language === 'spss18'
      ? operator.toUpperCase()
      : operator === 'and'
        ? '&'
        : '|'

  return parts.map((part) => `(${part})`).join(` ${symbol} `)
}
