// The only tolerated execution failures and differences. Each names the fault that causes it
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

// Empty since the condition model: every demo script runs.
export const expectedFailures: ExpectedFailure[] = []

/**
 * Flags that R and Python give differently because they treat missing values
 * differently: with an unknown condition R leaves the flag missing and Python
 * gives 1. Every differing record must be missing (R `NA`) on one side, and a
 * listed flag that agrees fails the run.
 */
export interface ExpectedDifference {
  dictionary: string
  presets: string[]
  flags: string[]
  fault: 'F6' | 'F7'
  owner: string
}

export const expectedDifferences: ExpectedDifference[] = [
  {
    dictionary: 'householdLabourSurvey',
    presets: withChecks,
    flags: [
      'flag_hours_worked_week_skip_pattern',
      'flag_wage_income_month_skip_pattern',
    ],
    fault: 'F6',
    owner: 'work package 1, task 4',
  },
  {
    dictionary: 'agriculturalHoldingSurvey',
    presets: withChecks,
    flags: ['flag_sales_value_lcu_skip_pattern'],
    fault: 'F6',
    owner: 'work package 1, task 4',
  },
  {
    dictionary: 'livestockCropModule',
    presets: withChecks,
    flags: [
      'flag_cattle_count_skip_pattern',
      'flag_small_ruminant_count_skip_pattern',
      'flag_poultry_count_skip_pattern',
      'flag_maize_area_ha_skip_pattern',
      'flag_maize_harvest_kg_skip_pattern',
      'flag_fertilizer_used_maize_skip_pattern',
      'flag_crop_sales_channel_skip_pattern',
    ],
    fault: 'F6',
    owner: 'work package 1, task 4',
  },
  {
    dictionary: 'incomeExpenditureModule',
    presets: withChecks,
    flags: [
      'flag_wage_income_month_skip_pattern',
      'flag_remittance_value_month_skip_pattern',
      'flag_rent_paid_month_skip_pattern',
    ],
    fault: 'F6',
    owner: 'work package 1, task 4',
  },
]
