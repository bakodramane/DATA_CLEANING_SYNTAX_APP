// One map of every name a script creates, built from the plan alone, so a flag
// has the same name in all four languages. Names are at most 32 characters
// (Stata) and unique, ignoring case, among themselves and among the plan's
// variables.
import type { CleaningPlan, CleaningStep } from '../core'
import {
  rendererComment,
  sanitizeCommentText,
  type LanguageCode,
} from '../i18n'
import { normalizeMethodName, stepFlagName, unique } from './helpers'

const MAX_LENGTH = 32

const VARIABLE_FLAGS = {
  range: ['range', '_range'],
  domain: ['domain', '_domain'],
  structural_missing: ['structural_missing', '_struct'],
  skip_pattern: ['skip_pattern', '_skip'],
  tukey: ['outlier_tukey', '_tukey'],
  mad: ['outlier_mad', '_mad'],
} as const

/** Names for intermediate results kept per variable. */
const STATISTICS = {
  q1: ['_q1', '_q1'],
  q3: ['_q3', '_q3'],
  iqr: ['_iqr', '_iqr'],
  lower: ['_lower_tukey', '_lo'],
  upper: ['_upper_tukey', '_up'],
  median: ['_median', '_med'],
  mad_value: ['_mad', '_mad'],
  values: ['_values', '_val'],
  n_valid: ['_n_valid', '_n'],
  tukey_ok: ['_tukey_ok', '_tok'],
  mad_ok: ['_mad_ok', '_mok'],
} as const

/** Working objects that each step of a kind can reuse. */
export type ScratchName =
  | 'is_blank'
  | 'make_flag'
  | 'row_order'
  | 'work_group'
  | 'work_copies'
  | 'work_valid'
  | 'work_value'
  | 'work_position'
  | 'work_low'
  | 'work_high'
  | 'work_low_all'
  | 'work_high_all'
  | 'data_for_imputation'
  | 'imputation_data'
  | 'imputation_variables'
  | 'imputed_array'
  | 'imputer'
  | 'mice_methods'
  | 'missing_summary'
  | 'missingness_summary'
  | 'summary_report_variables'
  | 'value_labels'
  | 'variable_labels'

export type VariableNameKind =
  | keyof typeof VARIABLE_FLAGS
  | keyof typeof STATISTICS
  | 'absdev'
  | 'missing_indicator'
  | 'value_label'

export type StepNameKind =
  | 'consistency'
  | 'duplicate'
  | 'duplicate_first'
  | 'duplicate_last'
  | 'duplicate_r_key'
  | 'duplicate_python_key'
  | 'missing_id'
  | 'mice_fit'
  | 'completed_data'

interface NameRequest {
  key: string
  /** The preferred name, used whenever it fits and is free. */
  base: string
  /** Parts of the fallback; only the stem is cut. */
  prefix: string
  stem: string
  tail: string
  max: number
  stepId?: string
  variables: string[]
}

export interface ListedName {
  name: string
  stepId?: string
  variables: string[]
}

export interface OutputNames {
  forVariable: (
    kind: VariableNameKind,
    step: CleaningStep,
    variable: string,
  ) => string
  forStep: (kind: StepNameKind, step: CleaningStep) => string
  /** A name tied to a variable rather than to a step. */
  forData: (kind: 'stata_missing', variable: string) => string
  scratch: (name: ScratchName) => string
  /** The names handed out so far, in plan order. */
  used: () => ListedName[]
}

export function createOutputNames(
  plan: CleaningPlan,
  dataFrameName = 'data',
): OutputNames {
  const requests = new Map<string, NameRequest>()
  const request = (next: NameRequest) => {
    if (!requests.has(next.key)) {
      requests.set(next.key, next)
    }
  }

  const known = new Set(plan.variables.map(({ name }) => name))
  plan.steps.forEach((step, index) => requestStep(step, index, known, request))
  requestScratch(dataFrameName, request)
  plan.variables.forEach(({ name }) =>
    request({
      key: `stata_missing||${name}`,
      base: `miss_${clean(name)}`,
      prefix: 'miss_',
      stem: clean(name),
      tail: '',
      // Local macro names are limited to 31 characters.
      max: 31,
      variables: [name],
    }),
  )

  const assigned = assign(
    [...requests.values()],
    plan.variables.map(({ name }) => name),
  )
  const usedKeys = new Set<string>()
  const take = (key: string): string => {
    const name = assigned.get(key)

    if (name === undefined) {
      throw new Error(`No output name was planned for ${key}.`)
    }

    usedKeys.add(key)
    return name
  }
  const stepKey = (step: CleaningStep) => String(plan.steps.indexOf(step))

  return {
    forVariable: (kind, step, variable) =>
      take(`${kind}|${stepKey(step)}|${variable}`),
    forStep: (kind, step) => take(`${kind}|${stepKey(step)}|`),
    forData: (kind, variable) => take(`${kind}||${variable}`),
    scratch: (name) => take(`scratch|${name}`),
    used: () =>
      [...requests.values()]
        .filter(({ key }) => usedKeys.has(key))
        .map(({ key, stepId, variables }) => ({
          name: assigned.get(key)!,
          stepId,
          variables,
        })),
  }
}

/** Comment lines that say what each created name is. */
export function renderOutputNames(
  names: OutputNames,
  language: LanguageCode,
  comment: (message: string) => string,
): string {
  const entries = names.used()

  if (entries.length === 0) {
    return ''
  }

  return [
    comment(rendererComment(language, 'names.heading')),
    ...entries.map(({ name, stepId, variables }) => {
      const source = stepId
        ? `${stepId}; ${variables.join(', ')}`
        : [rendererComment(language, 'names.temporary'), ...variables].join(
            '; ',
          )

      return comment(`- ${name}: ${sanitizeCommentText(source)}`)
    }),
    comment(rendererComment(language, 'names.limit')),
  ].join('\n')
}

function requestStep(
  step: CleaningStep,
  index: number,
  known: Set<string>,
  request: (next: NameRequest) => void,
): void {
  // Renderers skip variables that are not in the plan.
  const variables = unique(step.variables).filter((name) => known.has(name))

  const forVariable = (
    kind: VariableNameKind,
    variable: string,
    prefix: string,
    suffix: string,
    tail: string,
    max = MAX_LENGTH,
  ) =>
    request({
      key: `${kind}|${index}|${variable}`,
      base: clean(`${prefix}${variable}${suffix}`),
      prefix,
      stem: clean(variable),
      tail,
      max,
      stepId: step.id,
      variables: [variable],
    })
  const forStep = (
    kind: StepNameKind,
    base: string,
    prefix: string,
    stem: string,
    tail: string,
  ) =>
    request({
      key: `${kind}|${index}|`,
      base: clean(base),
      prefix,
      stem: clean(stem),
      tail,
      max: MAX_LENGTH,
      stepId: step.id,
      variables,
    })

  const flagFor = (kind: keyof typeof VARIABLE_FLAGS, variable: string) => {
    const [suffix, short] = VARIABLE_FLAGS[kind]
    request({
      key: `${kind}|${index}|${variable}`,
      base: clean(`flag_${variable}_${suffix}`).toLowerCase(),
      prefix: 'flag_',
      stem: clean(variable).toLowerCase(),
      tail: short,
      max: MAX_LENGTH,
      stepId: step.id,
      variables: [variable],
    })
  }
  const statistic = (kind: keyof typeof STATISTICS, variable: string) => {
    const [suffix, short] = STATISTICS[kind]
    forVariable(kind, variable, '', suffix, short)
  }

  switch (step.type) {
    case 'range_check':
    case 'domain_check': {
      const kind = step.type === 'range_check' ? 'range' : 'domain'
      variables.forEach((variable) => flagFor(kind, variable))
      break
    }
    case 'structural_missing_check':
    case 'skip_pattern_check': {
      const kind =
        step.type === 'skip_pattern_check'
          ? 'skip_pattern'
          : 'structural_missing'
      variables.slice(0, 1).forEach((variable) => flagFor(kind, variable))
      break
    }
    case 'outlier_flag': {
      const method = normalizeMethodName(step.parameters.method) ?? 'tukey'
      variables.forEach((variable) => {
        if (method === 'mad' || method === 'mad_robust') {
          statistic('median', variable)
          statistic('mad_value', variable)
          statistic('values', variable)
          statistic('n_valid', variable)
          statistic('mad_ok', variable)
          forVariable(
            'absdev',
            variable,
            'absdev_',
            '',
            '',
            // Stata keeps tempvar names in local macros, limited to 31.
            31,
          )
          flagFor('mad', variable)
        } else {
          statistic('q1', variable)
          statistic('q3', variable)
          statistic('iqr', variable)
          statistic('lower', variable)
          statistic('upper', variable)
          statistic('values', variable)
          statistic('n_valid', variable)
          statistic('tukey_ok', variable)
          flagFor('tukey', variable)
        }
      })
      break
    }
    case 'consistency_check':
      forStep(
        'consistency',
        stepFlagName(step, 'consistency'),
        'flag_',
        step.id.toLowerCase().replace(/^step_/, ''),
        '_consist',
      )
      break
    case 'duplicate_id_check': {
      if (step.parameters.checkDuplicates === false) {
        forStep(
          'missing_id',
          stepFlagName(step, 'missing_id'),
          'flag_',
          variables.join('_').toLowerCase(),
          '_misid',
        )
        break
      }

      // The key check keeps its flag names when the key changes.
      const recordKey = step.parameters.recordKey === true
      const full = stepFlagName(step, 'duplicate_id')
      const keys = variables.join('_').toLowerCase()
      forStep(
        'duplicate',
        recordKey ? 'flag_record_key_duplicate' : full,
        'flag_',
        keys,
        '_dupid',
      )
      forStep('duplicate_first', `${full}_first`, 'flag_', keys, '_first')
      forStep('duplicate_last', `${full}_last`, 'flag_', keys, '_last')
      forStep(
        'missing_id',
        recordKey
          ? 'flag_record_key_missing'
          : stepFlagName(step, 'missing_id'),
        'flag_',
        keys,
        '_misid',
      )
      forStep('duplicate_r_key', `${full}_key`, '', keys, '_key')
      forStep(
        'duplicate_python_key',
        `duplicate_key_${full}`,
        'dupkey_',
        keys,
        '',
      )
      break
    }
    case 'missingness_diagnosis':
      variables.forEach((variable) =>
        forVariable('missing_indicator', variable, 'missing_', '', ''),
      )
      break
    case 'value_label':
      variables.forEach((variable) =>
        forVariable('value_label', variable, '', '_lbl', '_lbl'),
      )
      break
    case 'imputation':
      forStep('mice_fit', 'mice_fit', '', 'mice_fit', '')
      forStep(
        'completed_data',
        'completed_data_example',
        '',
        'completed_data_example',
        '',
      )
      break
  }
}

function requestScratch(
  dataFrameName: string,
  request: (next: NameRequest) => void,
): void {
  const names: ScratchName[] = [
    'data_for_imputation',
    'imputation_data',
    'imputation_variables',
    'imputed_array',
    'imputer',
    'mice_methods',
    'missing_summary',
    'missingness_summary',
    'summary_report_variables',
    'value_labels',
    'variable_labels',
    'is_blank',
    'make_flag',
    'row_order',
    'work_group',
    'work_copies',
    'work_valid',
    'work_value',
    'work_position',
    'work_low',
    'work_high',
    'work_low_all',
    'work_high_all',
  ]

  names.forEach((name) => {
    const base =
      name === 'data_for_imputation' ? `${dataFrameName}_for_imputation` : name
    request({
      key: `scratch|${name}`,
      base,
      prefix: '',
      stem: base,
      tail: '',
      max: MAX_LENGTH,
      variables: [],
    })
  })
}

/**
 * Names that already fit are handed out first, so that a shortened name never
 * displaces one that needed no change.
 */
function assign(
  requests: NameRequest[],
  planVariables: string[],
): Map<string, string> {
  const taken = new Set(planVariables.map((name) => name.toLowerCase()))
  const assigned = new Map<string, string>()
  const claim = (key: string, name: string) => {
    taken.add(name.toLowerCase())
    assigned.set(key, name)
  }

  requests.forEach(({ key, base, max }) => {
    if (base.length <= max && !taken.has(base.toLowerCase())) {
      claim(key, base)
    }
  })

  requests
    .filter(({ key }) => !assigned.has(key))
    .forEach((request) => {
      for (let n = 1; ; n += 1) {
        const name = candidate(request, n)

        if (!taken.has(name.toLowerCase())) {
          claim(request.key, name)
          return
        }
      }
    })

  return assigned
}

function candidate(
  { base, prefix, stem, tail, max }: NameRequest,
  n: number,
): string {
  const number = n > 1 ? `_${n}` : ''

  if (base.length + number.length <= max) {
    return `${base}${number}`
  }

  const room = max - prefix.length - tail.length - number.length
  const cut = stem.slice(0, room).replace(/_+$/, '')

  return `${prefix}${cut}${tail}${number}`
}

function clean(value: string): string {
  return value.replace(/[^A-Za-z0-9_]+/g, '_')
}
