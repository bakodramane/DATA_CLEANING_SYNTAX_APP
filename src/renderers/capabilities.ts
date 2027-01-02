import type { CleaningStepType } from '../core'
import type {
  RendererCapability,
  RendererCapabilityMatrix,
  TargetLanguage,
} from '../core/models'

type CapabilityByLanguage = Record<TargetLanguage, RendererCapability>

const supported = (note?: string): RendererCapability => ({
  status: 'supported',
  ...(note ? { note } : {}),
})

/** R and Python are executed by the tests; SPSS and Stata are only written. */
const executedInRAndPython = (note?: string): CapabilityByLanguage => ({
  ...allLanguages(supported(note)),
  spss18: generated(note),
  stata14: generated(note),
})

const generated = (note?: string): RendererCapability => ({
  status: 'generated',
  ...(note ? { note } : {}),
})

const example = (note: string): RendererCapability => ({
  status: 'example',
  note,
})

const partiallySupported = (note: string): RendererCapability => ({
  status: 'partially_supported',
  note,
})

const unsupported = (note: string): RendererCapability => ({
  status: 'unsupported',
  note,
})

const allLanguages = (
  capability: RendererCapability,
): CapabilityByLanguage => ({
  spss18: capability,
  stata14: capability,
  r: capability,
  python: capability,
})

export const RENDERER_CAPABILITY_MATRIX: RendererCapabilityMatrix<CleaningStepType> =
  {
    import_declaration: allLanguages(
      unsupported(
        'Import metadata is preserved in the Cleaning Plan, not rendered as executable syntax.',
      ),
    ),
    variable_label: {
      spss18: generated(),
      stata14: generated(),
      r: supported(),
      python: partiallySupported(
        'Python stores variable labels in metadata dictionaries because pandas has no native SPSS/Stata-style labels.',
      ),
    },
    value_label: {
      spss18: generated(),
      stata14: generated(),
      r: supported(),
      python: partiallySupported(
        'Python stores value labels in metadata dictionaries for analyst review.',
      ),
    },
    missing_value_declaration: {
      spss18: generated(),
      stata14: partiallySupported(
        'Numeric declared codes are rendered with mvdecode; Stata extended missing values require analyst review.',
      ),
      r: supported(),
      python: supported(),
    },
    range_check: executedInRAndPython(),
    domain_check: executedInRAndPython(),
    structural_missing_check: allLanguages(
      partiallySupported(
        'Rendered as review flags or comments; structural missing values are not imputed or recoded automatically.',
      ),
    ),
    skip_pattern_check: allLanguages(
      partiallySupported(
        'Rendered as routing-violation flags when a simple applicability condition is available.',
      ),
    ),
    consistency_check: allLanguages(
      partiallySupported(
        'Rendered as a review flag only when the Cleaning Plan supplies a simple condition.',
      ),
    ),
    duplicate_id_check: executedInRAndPython(
      'Duplicate identifiers are flagged; records are not removed.',
    ),
    recode: allLanguages(
      unsupported('General recoding is not part of the current renderer path.'),
    ),
    derived_variable: allLanguages(
      unsupported(
        'Derived-variable creation is not part of the current renderer path.',
      ),
    ),
    outlier_flag: {
      spss18: partiallySupported(
        'SPSS v18 output computes Tukey and MAD flags; this syntax has been run in PSPP only. Advanced methods remain warnings.',
      ),
      stata14: generated(
        'Tukey and MAD flags are written, not run in Stata; advanced methods remain warnings.',
      ),
      r: supported(
        'Tukey and MAD flags are supported; advanced methods remain warnings.',
      ),
      python: supported(
        'Tukey and MAD flags are supported; advanced methods remain warnings.',
      ),
    },
    outlier_treatment: allLanguages(
      unsupported(
        'Outlier treatment is never automatic; no renderer deletes, caps, or winsorises values.',
      ),
    ),
    missingness_diagnosis: executedInRAndPython(),
    imputation: {
      spss18: example(
        'MULTIPLE IMPUTATION example; depends on the SPSS module and has not been run.',
      ),
      stata14: example('mi impute chained example; not run in Stata.'),
      r: example('mice example to adapt and review.'),
      python: example(
        'One dataset from IterativeImputer; no Rubin-style pooled inference.',
      ),
    },
    audit_log: allLanguages({
      status: 'comment_only',
      note: 'Review guidance in comments; no audit table is created.',
    }),
    summary_report: allLanguages(
      partiallySupported(
        'Rendered as simple summary commands or comments; formal reports remain a reviewer task.',
      ),
    ),
  }

export const DOCUMENTED_RENDERER_STEP_TYPES: CleaningStepType[] = [
  'import_declaration',
  'variable_label',
  'value_label',
  'missing_value_declaration',
  'range_check',
  'domain_check',
  'structural_missing_check',
  'skip_pattern_check',
  'consistency_check',
  'duplicate_id_check',
  'recode',
  'derived_variable',
  'outlier_flag',
  'outlier_treatment',
  'missingness_diagnosis',
  'imputation',
  'audit_log',
  'summary_report',
]

export function getRendererCapability(
  stepType: CleaningStepType,
  language: TargetLanguage,
): RendererCapability {
  return (
    RENDERER_CAPABILITY_MATRIX[stepType]?.[language] ??
    unsupported(`Step type "${stepType}" is not documented for ${language}.`)
  )
}
