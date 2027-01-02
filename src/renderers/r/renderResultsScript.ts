// The R results script: runs each check of the cleaning script on its own, on a
// copy of `data`, and writes one file of counts. The check lines are the ones
// renderRScript makes; this file adds only the counting.
import {
  conditionVariables,
  missingnessVariables,
  stepCondition,
  valueKind,
  type CleaningPlan,
  type CleaningStep,
} from '../../core'
import { rendererComment, sanitizeCommentText } from '../../i18n'
import { translateCondition } from '../conditions'
import { renderRevisionLine, renderScriptStatus } from '../helpers'
import { resultEntries, type PlannedResult } from '../resultEntries'
import type { RenderedScript, RenderOptions } from '../types'
import {
  formatGeneratedAt,
  formatRCharacterVector,
  makeFilename,
  quoteRString,
  rName,
} from './helpers'
import { buildRScript } from './renderRScript'

export const RESULTS_FORMAT = 'data-cleaning-syntax-results'
export const RESULTS_SCHEMA_VERSION = 1

const ROUTING_STEPS = ['structural_missing_check', 'skip_pattern_check']

/**
 * JSON in ASCII, so that the file is UTF-8 whatever the locale of the machine.
 */
function json(value: unknown): string {
  return JSON.stringify(value).replace(
    /[\u007f-\uffff]/g,
    (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`,
  )
}

const rJson = (value: unknown) => quoteRString(json(value))

interface Reads {
  /** Every column the check reads. */
  all: string[]
  /** Columns whose value it compares as a number or as text. */
  number: string[]
  text: string[]
  /** Columns without whose value the flag can be missing. */
  needed: string[]
}

function reads(plan: CleaningPlan, entry: PlannedResult): Reads {
  const variables = new Map(
    plan.variables.map((variable) => [variable.name, variable]),
  )
  const kind = (names: string[], wanted: 'number' | 'text') =>
    names.filter((name) => {
      const variable = variables.get(name)
      return variable && valueKind(variable) === wanted
    })
  const typed = (all: string[], values: string[], needed = values) => ({
    all: [...new Set(all)],
    number: kind(values, 'number'),
    text: kind(values, 'text'),
    needed,
  })

  if (entry.step.type === 'duplicate_id_check') {
    return {
      all: entry.variables,
      number: [],
      text: [],
      needed: entry.measure === 'duplicate' ? entry.variables : [],
    }
  }

  const condition = stepCondition(entry.step, variables)

  if (condition.status !== 'executable') {
    return typed(entry.variables, entry.variables)
  }

  const compared = missingnessVariables(condition.condition)
  const target = ROUTING_STEPS.includes(entry.step.type) ? entry.variables : []

  return typed(
    [...target, ...conditionVariables(condition.condition)],
    compared,
  )
}

type Built = ReturnType<typeof buildRScript>

/** The code of an entry, or why the script has none to run. */
function entryCode({ context, coverage }: Built, entry: PlannedResult) {
  const check = coverage.checks[entry.check]
  const code = context.parts.checks
    .get(entry.step)
    ?.get(
      entry.stepType === 'consistency_check' ||
        entry.stepType === 'duplicate_id_check'
        ? ''
        : entry.variables[0],
    )

  return check.status === 'executable' && code
    ? { check, code }
    : { check, unavailable: check.reason?.code ?? 'not_written' }
}

/** What the results file of a plan must hold: the importer checks against it. */
export function plannedResults(plan: CleaningPlan) {
  const built = buildRScript(plan, { dataFrameName: 'data' })

  return resultEntries(plan).map((entry) => ({
    ...entry,
    unavailable: entryCode(built, entry).unavailable,
  }))
}

export function renderRResultsScript(
  plan: CleaningPlan,
  options: RenderOptions = {},
): RenderedScript {
  const language = options.language ?? 'en'
  const built = buildRScript(plan, { ...options, dataFrameName: 'data' })
  const { context, coverage } = built
  const { parts, tests, variablesByName } = context
  const t = (key: string, values = {}) =>
    rendererComment(language, `results.${key}`, values)
  const blank = tests.helper()
  const vector = (names: string[]) =>
    names.length > 0 ? formatRCharacterVector(names) : 'character(0)'

  // Where a condition can be run, the records certainly routed past a variable.
  const routing = plan.steps.flatMap((step: CleaningStep) => {
    if (!ROUTING_STEPS.includes(step.type)) {
      return []
    }

    const resolved = stepCondition(step, variablesByName)
    const target = step.variables[0]

    if (resolved.status !== 'executable' || !variablesByName.has(target)) {
      return []
    }

    const compared = missingnessVariables(resolved.condition)
    const ofKind = (wanted: string) =>
      compared.filter(
        (name) => valueKind(variablesByName.get(name)!) === wanted,
      )
    const expression = translateCondition(
      resolved.condition,
      step.type === 'structural_missing_check',
      'r',
      tests,
      'data',
    )

    return [
      [
        '.results_route(',
        `  ${quoteRString(target)},`,
        `  reads = ${vector(conditionVariables(resolved.condition))},`,
        `  number = ${vector(ofKind('number'))},`,
        `  text = ${vector(ofKind('text'))},`,
        `  routed = function() ${expression}`,
        ')',
      ].join('\n'),
    ]
  })

  const declarations = parts.declarations.map(({ variable, lines }) =>
    [
      `.results_declare(${quoteRString(variable)}, function() {`,
      ...lines.map((line) => `  ${line}`),
      '  data',
      '})',
    ].join('\n'),
  )

  const entries = resultEntries(plan).map((entry) => {
    const { check, code, unavailable } = entryCode(built, entry)
    const fragment = rJson({
      stepId: entry.stepId,
      variables: entry.variables,
      measure: entry.measure,
    }).replace(/\}"$/, '"')
    const title = `# ${sanitizeCommentText(`${entry.stepId}; ${entry.variables.join(', ')}; ${entry.measure}`)}`

    if (!code) {
      return [
        title,
        `.results_add(${fragment}, "unavailable", ${quoteRString(unavailable!)})`,
      ].join('\n')
    }

    // A duplicate check flags missing identifiers first, then duplicates.
    const flag = check.flags[entry.measure === 'duplicate' ? 1 : 0]
    const { all, number, text, needed } = reads(plan, entry)

    return [
      title,
      '.results_check(',
      `  ${fragment},`,
      `  flag = ${quoteRString(flag)},`,
      `  reads = ${vector(all)},`,
      `  number = ${vector(number)},`,
      `  text = ${vector(text)},`,
      `  needed = ${vector(needed)},`,
      '  code = function() {',
      ...code.lines.map((line) => `    ${line}`),
      `    list(flags = data[[${quoteRString(flag)}]]${
        code.outlier
          ? `, count = ${code.outlier.count}, ok = ${code.outlier.ok}`
          : ''
      })`,
      '  }',
      ')',
    ].join('\n')
  })

  const own = [
    ...new Set([
      ...coverage.checks.flatMap(({ flags }) => flags),
      ...parts.indicators,
    ]),
  ]
  const slug = makeFilename(plan).replace(/-r-cleaning-script\.R$/, '')
  const { projectRevision, contentFingerprint, checksFingerprint } =
    plan.metadata
  const head = [
    `"format": ${json(RESULTS_FORMAT)}`,
    `"schemaVersion": ${RESULTS_SCHEMA_VERSION}`,
    `"projectId": ${json(plan.id.replace(/^project-/, ''))}`,
    `"planRevision": ${json(projectRevision ?? null)}`,
    `"contentFingerprint": ${json(contentFingerprint ?? null)}`,
    `"checksFingerprint": ${json(checksFingerprint ?? null)}`,
  ]
  const comment = (message: string) => `# ${message}`
  const rule = '# ============================================================'

  const sections = [
    [
      rule,
      `# ${t('title')}`,
      `# ${rendererComment(language, 'title.timestamp', { generatedAt: formatGeneratedAt(options.generatedAt) })}`,
      `# ${rendererComment(language, 'title.plan', { title: plan.metadata.title })}`,
      `# ${rendererComment(language, 'title.planId', { id: plan.id })}`,
      ...renderRevisionLine(plan, language).map(comment),
      '#',
      ...['does', 'how', 'untouched', 'confidential'].map(
        (key) => `# ${t(key)}`,
      ),
      rule,
    ].join('\n'),
    renderScriptStatus(coverage, 'r', language, comment, options.build),
    'local({',
    [
      '.results_input <- get0("data")',
      'if (is.null(.results_input) || is.function(.results_input)) {',
      `  stop(${quoteRString(t('noData'))}, call. = FALSE)`,
      '}',
      'if (!is.data.frame(.results_input)) {',
      `  stop(${quoteRString(t('notDataFrame'))}, call. = FALSE)`,
      '}',
      'if (anyDuplicated(names(.results_input))) {',
      `  stop(${quoteRString(t('duplicatedNames'))}, call. = FALSE)`,
      '}',
      `.results_own <- ${vector(own)}`,
      '.results_taken <- intersect(.results_own, names(.results_input))',
      'if (length(.results_taken) > 0L) {',
      `  stop(${quoteRString(t('alreadyRun'))}, " ", paste(.results_taken, collapse = ", "), call. = FALSE)`,
      '}',
      'if (!requireNamespace("dplyr", quietly = TRUE)) {',
      `  stop(${quoteRString(`${t('package')} dplyr`)}, call. = FALSE)`,
      '}',
      'mutate <- dplyr::mutate',
      'if_else <- dplyr::if_else',
      'select <- dplyr::select',
      'all_of <- dplyr::all_of',
      '`%>%` <- dplyr::`%>%`',
    ].join('\n'),
    tests.preamble().join('\n'),
    COUNTING.replaceAll('is_blank(', `${rName(blank)}(`),
    'data <- dplyr::ungroup(.results_input)',
    ...declarations,
    ...routing,
    ...entries,
    [
      '.results_names <- names(.results_input)',
      '.results_bytes <- raw(0)',
      'for (.results_index in seq_along(.results_names)) {',
      '  .results_name <- .results_names[[.results_index]]',
      '  if (Encoding(.results_name) == "latin1" || !validUTF8(.results_name)) {',
      '    .results_name <- iconv(.results_name, "latin1", "UTF-8")',
      '  }',
      '  .results_bytes <- c(.results_bytes, if (.results_index > 1L) as.raw(10L), charToRaw(.results_name))',
      '}',
      '.results_hashed <- tempfile()',
      'writeBin(.results_bytes, .results_hashed)',
      '.results_hash <- unname(tools::md5sum(.results_hashed))',
      'unlink(.results_hashed)',
      '.results_time <- Sys.time()',
      '.results_suffix <- basename(tempfile(""))',
      '.results_run_id <- paste0(',
      '  format(.results_time, "%Y%m%dT%H%M%SZ", tz = "UTC"), "-",',
      '  substr(.results_suffix, nchar(.results_suffix) - 3L, nchar(.results_suffix))',
      ')',
      '.results_json <- paste0(',
      `  ${quoteRString(`{\n  ${head.join(',\n  ')},\n`)},`,
      '  "  \\"runId\\": \\"", .results_run_id, "\\",\\n",',
      '  "  \\"runAt\\": \\"", format(.results_time, "%Y-%m-%dT%H:%M:%SZ", tz = "UTC"), "\\",\\n",',
      `  ${quoteRString(`  "versions": {"app": ${json(options.build ?? 'unknown')}, "r": "`)},`,
      '  as.character(getRversion()), "\\", \\"dplyr\\": \\"",',
      '  as.character(utils::packageVersion("dplyr")), "\\"},\\n",',
      '  "  \\"dataset\\": {\\"rows\\": ", .results_number(nrow(data)),',
      '  ", \\"columns\\": ", .results_number(ncol(.results_input)),',
      '  ", \\"variableNamesHash\\": \\"md5:", .results_hash, "\\"},\\n",',
      '  "  \\"weighted\\": false,\\n",',
      '  "  \\"checks\\": [\\n", paste(.results_entries, collapse = ",\\n"), "\\n  ]\\n}\\n"',
      ')',
      `.results_file <- paste0(${quoteRString(`${slug}-results-`)}, .results_run_id, ".json")`,
      'if (file.exists(.results_file)) {',
      `  stop(${quoteRString(t('exists'))}, " ", .results_file, call. = FALSE)`,
      '}',
      '# Written under another name first, so that a file is never half written.',
      '.results_part <- tempfile(".results-", tmpdir = ".", fileext = ".part")',
      'writeBin(charToRaw(.results_json), .results_part)',
      'if (!file.rename(.results_part, .results_file)) {',
      '  unlink(.results_part)',
      `  stop(${quoteRString(t('notWritten'))}, call. = FALSE)`,
      '}',
      `message(${quoteRString(t('written'))}, " ", normalizePath(.results_file))`,
      `message(${quoteRString(t('confidential'))})`,
      'invisible(NULL)',
    ].join('\n'),
    '})',
  ]

  return {
    language: 'r',
    filename: `${slug}-r-results-script.R`,
    content: `${sections.filter(Boolean).join('\n\n')}\n`,
    warnings: [],
    unsupportedSteps: [],
    requiresAdaptation: context.requiresAdaptation,
    coverage,
  }
}

// How a check is run and counted. Error and warning messages can hold data
// values: they are shown on screen and never written to the file.
const COUNTING = `\`%||%\` <- function(x, y) if (is.null(x)) y else x
.results_entries <- character(0)
.results_undeclared <- character(0)
.results_routed <- list()

.results_number <- function(x) sprintf("%.0f", as.numeric(x))

.results_add <- function(entry, status, reason = NULL, counts = NULL) {
  text <- paste0("    ", entry, ", \\"status\\": \\"", status, "\\"")
  if (!is.null(reason)) {
    text <- paste0(text, ", \\"reason\\": \\"", reason, "\\"")
  }
  if (!is.null(counts)) {
    text <- paste0(text, paste0(", \\"", names(counts), "\\": ", .results_number(counts), collapse = ""))
  }
  .results_entries <<- c(.results_entries, paste0(text, "}"))
}

# A warning can mean a changed result (a value turned into NA, for example), so
# it fails the check as an error does.
.results_try <- function(code) {
  warned <- FALSE
  failed <- FALSE
  value <- tryCatch(
    withCallingHandlers(code(), warning = function(w) {
      warned <<- TRUE
      message(conditionMessage(w))
      invokeRestart("muffleWarning")
    }),
    error = function(e) {
      failed <<- TRUE
      message(conditionMessage(e))
      NULL
    }
  )
  list(value = value, reason = if (failed) "error" else if (warned) "warning")
}

# A column of another kind than the dictionary says would be compared wrongly
# without any message: a factor by its levels, a number held as text by its
# letters.
.results_wrong_type <- function(number, text) {
  any(vapply(number, function(name) {
    x <- data[[name]]
    !(is.numeric(x) || is.logical(x) || all(is_blank(x)))
  }, logical(1))) || any(vapply(text, function(name) {
    is.numeric(data[[name]]) && !all(is_blank(data[[name]]))
  }, logical(1)))
}

.results_declare <- function(name, code) {
  if (!name %in% names(data)) {
    return(invisible(NULL))
  }
  result <- .results_try(code)
  if (is.null(result$reason)) {
    data <<- result$value
  } else {
    .results_undeclared <<- c(.results_undeclared, name)
  }
}

# Records that a condition certainly routes past a variable.
.results_route <- function(target, reads, number, text, routed) {
  if (!all(c(target, reads) %in% names(data)) ||
      any(reads %in% .results_undeclared) ||
      .results_wrong_type(number, text)) {
    return(invisible(NULL))
  }
  result <- .results_try(routed)
  if (is.null(result$reason)) {
    past <- rep_len(result$value %in% TRUE, nrow(data))
    .results_routed[[target]] <<- past | (.results_routed[[target]] %||% FALSE)
  }
}

.results_check <- function(entry, flag, reads, number, text, needed, code) {
  if (!all(reads %in% names(data))) {
    return(.results_add(entry, "failed", "variable_not_in_data"))
  }
  if (nrow(data) == 0L) {
    return(.results_add(entry, "skipped", "no_rows"))
  }
  if (any(reads %in% .results_undeclared)) {
    return(.results_add(entry, "failed", "declaration_failed"))
  }
  if (.results_wrong_type(number, text)) {
    return(.results_add(entry, "failed", "type_mismatch"))
  }
  result <- .results_try(code)
  if (!is.null(result$reason)) {
    return(.results_add(entry, "failed", result$reason))
  }
  value <- result$value
  if (!is.null(value$count) && value$count < 20) {
    return(.results_add(entry, "skipped", "too_few_values"))
  }
  if (!is.null(value$ok) && !value$ok) {
    return(.results_add(entry, "skipped", "no_spread"))
  }
  flags <- value$flags
  if (length(flags) != nrow(data) || !all(flags %in% c(0L, 1L, NA))) {
    return(.results_add(entry, "failed", "counts_inconsistent"))
  }
  eligible <- sum(!is.na(flags))
  if (eligible == 0L) {
    return(.results_add(entry, "skipped", "no_eligible_record"))
  }
  # Not applicable: every blank value the check needs is routed past.
  blank <- logical(nrow(data))
  unexplained <- logical(nrow(data))
  for (name in needed) {
    empty <- is_blank(data[[name]])
    blank <- blank | empty
    unexplained <- unexplained | (empty & !(.results_routed[[name]] %||% FALSE))
  }
  counts <- c(
    eligible = eligible,
    flagged = sum(flags == 1L, na.rm = TRUE),
    notApplicable = sum(is.na(flags) & blank & !unexplained),
    missingInformation = sum(is.na(flags) & !(blank & !unexplained))
  )
  if (counts[["eligible"]] + counts[["notApplicable"]] + counts[["missingInformation"]] != nrow(data) ||
      counts[["flagged"]] > counts[["eligible"]]) {
    return(.results_add(entry, "failed", "counts_inconsistent"))
  }
  .results_add(entry, "completed", counts = counts)
}`
