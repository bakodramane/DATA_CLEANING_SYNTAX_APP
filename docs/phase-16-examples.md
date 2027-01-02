# Phase 16 Official-Statistics Examples

These examples strengthen methodology review without adding AI features,
backend services, telemetry, cloud storage, authentication, script execution, or
major UI changes.

The source of truth is
`src/core/fixtures/official-statistics-examples.ts`. Tests validate that each
synthetic dictionary imports, generates a valid Cleaning Plan, and renders in
SPSS v18, Stata v14, R, and Python.

## Synthetic Demo Dictionaries

Included dictionaries:

- `householdLabourSurvey`: household roster, labour status, hours worked, wage
  income, survey weights, strata, PSUs, missing codes, and labour skip patterns.
- `agriculturalHoldingSurvey`: holdings, holder characteristics, land area,
  parcels, crops, production, sales, design variables, and missing codes.
- `livestockCropModule`: livestock applicability, animal counts, maize routing,
  crop area, harvest, fertilizer, and sales channels.
- `incomeExpenditureModule`: wage income, remittances, rent, food, health, total
  expenditure, declared missing codes, not-applicable codes, and skip patterns.

## Example Cleaning Plan Fragment

```json
{
  "id": "phase16-income-expenditure-plan",
  "metadata": {
    "title": "Synthetic income and expenditure module Cleaning Plan",
    "assumptions": [
      "The example is synthetic and contains metadata only; it is not based on real survey microdata.",
      "Generated syntax is a review draft and must be checked by survey statisticians before production use.",
      "Structural missingness, identifiers, weights, strata, and PSUs are protected from imputation-style treatment."
    ]
  },
  "steps": [
    {
      "id": "inc_exp_wage_structural_missing",
      "type": "structural_missing_check",
      "variables": ["wage_income_month", "received_wage_income"],
      "parameters": { "condition": "received_wage_income != 1" },
      "defaultAction": "flag",
      "requiresReview": true
    },
    {
      "id": "inc_exp_total_imputation_review",
      "type": "imputation",
      "variables": ["total_expenditure_month"],
      "parameters": {
        "method": "mice_pmm",
        "targetMissingness": ["item_nonresponse", "dont_know", "refusal"],
        "includeStructuralMissing": false
      },
      "defaultAction": "impute",
      "isAutomatic": false,
      "requiresReview": true
    }
  ]
}
```

## Generated Syntax Output Examples

For current output in all four languages, read the full-file golden scripts in
`tests/renderers/golden/`. They are regenerated only for intended changes and
compared by the tests, so they do not go out of date. They are drafts for review:
SPSS and Stata output has not been run in SPSS or Stata.

## Reviewer Notes

The examples show how generated syntax should flag review issues rather than
silently treating data. Production teams should still verify questionnaire
routing, structural missingness, missing codes, outliers, imputation methods,
and documentation before using generated scripts in an official workflow.
