// The only tolerated execution failures. Each names the fault that causes it
// (docs/baseline.md). A listed script that runs, or that fails with another
// message, fails the run: remove or update the entry when the fault is fixed.
// This list must be empty when work package 1 closes.

export interface ExpectedFailure {
  dictionary: string
  language: 'r' | 'python'
  presets: string[]
  fault: string
  error: RegExp
}

const withChecks = [
  'basic_validation',
  'validation_outlier_review',
  'analysis_ready_imputation',
]

export const expectedFailures: ExpectedFailure[] = [
  {
    dictionary: 'householdLabourSurvey',
    language: 'r',
    presets: withChecks,
    fault: 'F1',
    error: /unexpected 'in'[\s\S]*employment_status in/,
  },
  {
    dictionary: 'householdLabourSurvey',
    language: 'python',
    presets: withChecks,
    fault: 'F1',
    error: /employment_status in 1\.\.4[\s\S]*SyntaxError/,
  },
  {
    dictionary: 'agriculturalHoldingSurvey',
    language: 'r',
    presets: withChecks,
    fault: 'F1',
    error: /unexpected symbol[\s\S]*main_crop_code not/,
  },
  {
    dictionary: 'agriculturalHoldingSurvey',
    language: 'python',
    presets: withChecks,
    fault: 'F1',
    error: /main_crop_code not missing[\s\S]*SyntaxError/,
  },
  {
    dictionary: 'livestockCropModule',
    language: 'python',
    presets: withChecks,
    fault: 'N2',
    error: /NameError: name 'livestock_module_applicable' is not defined/,
  },
  {
    dictionary: 'incomeExpenditureModule',
    language: 'python',
    presets: withChecks,
    fault: 'N2',
    error: /NameError: name 'received_wage_income' is not defined/,
  },
]
