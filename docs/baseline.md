# Baseline: faults F1 to F12

Date: 1 January 2027. App v0.9.0, branch `wp0-baseline` (product code as at commit `2b5fedd`).
No product code, golden file or dependency was changed.

## How to read this

- All data and dictionaries are synthetic.
- Scripts were generated from the real app modules. Most faults use the same calls as the wizard
  (CSV import, default rule selection, plan, renderer). Some use the renderer test fixtures
  (`tests/renderers/rendererTestFixture.ts`) or a plan edited by hand; each section says which.
- R and Python output was executed.
- **PSPP is GNU PSPP 2.0.0, not SPSS.** It is an early warning only. No SPSS was run.
- **No Stata was run.** Statements about Stata come from the generated text and documented Stata
  behaviour, and are marked "not executed".
- The harness is throwaway code kept outside the repository.

## Environment

| Item    | Version                                                                      |
| ------- | ---------------------------------------------------------------------------- |
| System  | Ubuntu 24.04.5 LTS (cloud container)                                         |
| Node    | 22.24.0 (npm 10.9.9)                                                         |
| R       | 4.3.3; dplyr 1.1.4, labelled 2.12.0, haven 2.5.4, mice 3.16.0                |
| Python  | 3.13.18; pandas 3.0.5, numpy 2.5.3, scikit-learn 1.10.0                      |
| PSPP    | 2.0.0                                                                        |
| Browser | Installed Chrome, through `playwright.config.ts` (no browser was downloaded) |

## Baseline checks

| Command                | Result                                                             |
| ---------------------- | ------------------------------------------------------------------ |
| `npm ci`               | exit 0                                                             |
| `npm run format`       | exit 0, "All matched files use Prettier code style!" (no rewrites) |
| `npm run lint`         | exit 0                                                             |
| `npm test`             | exit 0, 27 files passed, 159 tests passed                          |
| `npm run build`        | exit 0, 105 modules, PWA precache 17 entries                       |
| `npm run test:e2e`     | exit 0, 9 passed                                                   |
| `npm audit --omit=dev` | exit 0, "found 0 vulnerabilities"                                  |

The checks pass while the faults below exist: golden tests compare script text and never run it.

## Summary

| Fault | Status                                                            |
| ----- | ----------------------------------------------------------------- |
| F1    | Reproduced                                                        |
| F2    | Reproduced                                                        |
| F3    | Reproduced                                                        |
| F4    | Reproduced, including collisions                                  |
| F5    | Reproduced in the text; effect in Stata not executed              |
| F6    | Reproduced in R, Python and PSPP; Stata not executed              |
| F7    | Partly: PSPP as described; R depends on how blank text was read   |
| F8    | Reproduced for Tukey and MAD in SPSS syntax only                  |
| F9    | Reproduced for weight, stratum and PSU                            |
| F10   | Reproduced; fixed in WP2 (`25e208e`, `d02a033`)                   |
| F11   | Reproduced                                                        |
| F12   | Reproduced                                                        |
| N1    | New: every default demo script creates some flags twice           |
| N2    | New: Python skip-pattern lines use bare variable names            |
| N3    | New: a condition can run before its variable's codes are declared |
| N4    | New: more than three declared codes break the SPSS syntax         |

## F1. Free-text conditions reach executable code

**Status: reproduced.**

Input (CSV import, default preset `basic_validation`):

```csv
variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern
employed,Employed,nominal,analysis,1=Yes; 2=No,,,,
hours_worked,Hours,count,analysis,,,0,168,Ask if respondent is employed
```

Plan validation returned `{"valid":true,"issues":[],"errors":[],"warnings":[]}`.

| Language | Evidence                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| R        | executed: `parse error: f1.R:114:52: unexpected 'if'`                                                                           |
| Python   | executed: `SyntaxError line 125: ~(Ask if respondent is employed) & data["hours_worked"].notna(),`                              |
| PSPP     | executed: `IF: Unknown identifier Ask.` then `Stopping syntax file processing`                                                  |
| Stata    | not executed: `generate byte flag_hours_worked_skip_pattern = !(Ask if respondent is employed) & ...` is not a valid expression |

Built-in demo dictionaries (all four, each under all four presets; data synthetic):

- Household: `employment_status in 1..4`. R `unexpected 'in'`, Python `SyntaxError`, for every
  preset except `documentation_only`. PSPP: `IF: Syntax error expecting ')'`.
- Agriculture: `main_crop_code not missing`. R `unexpected symbol`, Python `SyntaxError`, same
  presets. PSPP: the same kind of error.
- Livestock and income modules: R parses and runs under the first three presets; Python fails (N2).
- All 16 plans validated with no issue.

Source: `src/importers/convertRows.ts:136-141` (text stored as the condition),
`src/renderers/helpers.ts:271-309` (copied into each language).

## F2. Python compound conditions lack brackets

**Status: reproduced.**

Input: the agriculture golden plan, condition `sales_value > 0 && production_qty <= 0`. The
generated Python (also `tests/renderers/golden/agriculture.python.expected.py`) was executed on a
synthetic file:

```text
TypeError: Cannot perform 'rand_' with a dtyped [float64] array and scalar of type [bool]
```

The same condition with brackets ran and gave `[1, 0, 0, 0, 0, 0]` on the F6 rows. The household and
structural-missing golden Python scripts ran. All three golden R scripts ran.

Difference from the brief: no built-in demo dictionary or app rule produces this compound condition
(the only consistency rule is optional, for dates, and needs metadata the wizard never supplies). It
arises from the fixtures, from a plan built outside the wizard, or from a compound condition typed in
the skip-pattern column.

Source: `src/renderers/helpers.ts:285-304`, `src/renderers/python/renderPythonScript.ts:438`.

## F3. R imputation fails with value labels

**Status: reproduced** (mice 3.16.0, labelled 2.12.0).

Input (preset `analysis_ready_imputation`): `sex` nominal `1=Male; 2=Female`, `age` count,
`income` continuous; 40 synthetic records with missing `sex` and `income`. Plan valid.

| Run                                                  | Result                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Generated script                                     | `Error: Can't convert 'value' <character> to <double>.`       |
| Minimal `mice()` on a `haven_labelled` column        | same error, after `Type mismatch for variable(s): sex`        |
| Minimal `mice()` with the column converted to factor | ran                                                           |
| Generated script without the `val_labels` lines      | `Error: 'x' must be numeric` (numeric column given `polyreg`) |

So removing the labels is not enough: a categorical variable must also reach mice as a factor. The
income and livestock demo R scripts under `analysis_ready_imputation` fail with the first error too.

Source: `src/renderers/r/renderRScript.ts:207` (`val_labels`) and `:609-621` (mice call).

## F4. Stata names over 32 characters, and collisions

**Status: reproduced.** The Stata effect is not executed; Stata limits variable and scalar names to
32 characters.

Names over 32 characters in the generated Stata for the demo dictionaries (41 distinct, all presets;
flags, missingness indicators and scalars). H household, A agriculture, L livestock, I income.

| Length | Name                                          | In   |
| ------ | --------------------------------------------- | ---- |
| 43     | `flag_health_expenditure_month_outlier_tukey` | I    |
| 42     | `flag_total_expenditure_month_outlier_tukey`  | I    |
| 41     | `flag_remittance_value_month_outlier_tukey`   | I    |
| 41     | `flag_health_expenditure_month_outlier_mad`   | I    |
| 40     | `flag_remittance_value_month_skip_pattern`    | I    |
| 40     | `flag_food_expenditure_week_outlier_tukey`    | I    |
| 40     | `flag_total_expenditure_month_outlier_mad`    | I    |
| 39     | `flag_livestock_module_applicable_domain`     | L    |
| 39     | `flag_fertilizer_used_maize_skip_pattern`     | L    |
| 39     | `flag_small_ruminant_count_outlier_tukey`     | L    |
| 39     | `flag_remittance_value_month_outlier_mad`     | I    |
| 38     | `flag_small_ruminant_count_skip_pattern`      | L    |
| 38     | `flag_food_expenditure_week_outlier_mad`      | I    |
| 37     | `flag_small_ruminant_count_outlier_mad`       | L    |
| 36     | `flag_hours_worked_week_outlier_tukey`        | H    |
| 36     | `flag_wage_income_month_outlier_tukey`        | H, I |
| 36     | `flag_crop_sales_channel_skip_pattern`        | L    |
| 36     | `health_expenditure_month_lower_tukey`        | I    |
| 36     | `health_expenditure_month_upper_tukey`        | I    |
| 35     | `flag_hours_worked_week_skip_pattern`         | H    |
| 35     | `flag_wage_income_month_skip_pattern`         | H, I |
| 35     | `missing_livestock_module_applicable`         | L    |
| 35     | `flag_maize_harvest_kg_outlier_tukey`         | L    |
| 35     | `flag_health_expenditure_month_range`         | I    |
| 35     | `total_expenditure_month_lower_tukey`         | I    |
| 35     | `total_expenditure_month_upper_tukey`         | I    |
| 34     | `flag_hours_worked_week_outlier_mad`          | H    |
| 34     | `flag_wage_income_month_outlier_mad`          | H, I |
| 34     | `flag_sales_value_lcu_outlier_tukey`          | A    |
| 34     | `flag_maize_harvest_kg_skip_pattern`          | L    |
| 34     | `flag_total_expenditure_month_range`          | I    |
| 34     | `remittance_value_month_lower_tukey`          | I    |
| 34     | `remittance_value_month_upper_tukey`          | I    |
| 34     | `flag_rent_paid_month_outlier_tukey`          | I    |
| 33     | `flag_sales_value_lcu_skip_pattern`           | A    |
| 33     | `flag_fertilizer_used_maize_domain`           | L    |
| 33     | `flag_maize_harvest_kg_outlier_mad`           | L    |
| 33     | `flag_remittance_value_month_range`           | I    |
| 33     | `flag_rent_paid_month_skip_pattern`           | I    |
| 33     | `food_expenditure_week_lower_tukey`           | I    |
| 33     | `food_expenditure_week_upper_tukey`           | I    |

Truncation does collide. Two identifiers, `identification_number_household_a` and `..._b`, through
the wizard calls:

```stata
duplicates tag identification_number_household_a, generate(flag_step_identification_number_)
duplicates tag identification_number_household_b, generate(flag_step_identification_number_)
```

Two consistency steps with hand-made ids `step_consistency_sales_against_x` and `..._y` both give
`flag_step_consistency_sales_agai`. Stata would stop on the second with "already defined" (not
executed).

Source: `src/renderers/helpers.ts:77-88` (no limit), `:267-269`;
`src/renderers/stata/renderStataDoFile.ts:443`, `:478` (truncation, no check), `:638-663`.

## F5. Stata uses `&&` and `||`

**Status: reproduced in the generated text; not executed in Stata.**

```stata
generate byte flag_ag_sales_consistency_consis = (sales_value > 0 && production_qty <= 0)
generate byte flag_school_attendance_skip_pattern = !((age >= 6) && (age <= 24)) & !missing(school_attendance)
```

From the golden fixtures. Stata documents `&` and `|` only. The household fixture
`employment_status == 1 || ...` conditions take the same route: the Stata branch of the translator
changes nothing (`src/renderers/helpers.ts:271-309`).

## F6. Languages disagree on missing condition variables

**Status: reproduced in R, Python and PSPP.**

Structural-missing golden plan, routing steps only. Flags are "structural missing" (breach when
`employment_status != 1` and wage present) and "skip pattern" (applicable when
`employment_status == 1`). Both flags are shown as `structural / skip`.

| `wage_income` | `employment_status` | R (executed) | Python (executed) | PSPP (executed) | Stata (not executed) |
| ------------- | ------------------- | ------------ | ----------------- | --------------- | -------------------- |
| 100           | 1                   | 0 / 0        | 0 / 0             | 0 / 0           | 0 / 0                |
| 100           | 2                   | 1 / 1        | 1 / 1             | 1 / 1           | 1 / 1                |
| 100           | missing             | NA / NA      | 1 / 1             | 0 / 0           | 1 / 1                |
| missing       | missing             | 0 / 0        | 0 / 0             | 0 / 0           | 0 / 0                |
| missing       | 1                   | 0 / 0        | 0 / 0             | 0 / 0           | 0 / 0                |

Consistency condition `sales_value > 0 && production_qty <= 0`:

| `sales_value` | `production_qty` | R   | Python (brackets added by hand, see F2) | PSPP | Stata (not executed)       |
| ------------- | ---------------- | --- | --------------------------------------- | ---- | -------------------------- |
| 100           | 0                | 1   | 1                                       | 1    | 1 (if `&&` were `&`)       |
| 100           | 5                | 0   | 0                                       | 0    | 0                          |
| missing       | 0                | NA  | 0                                       | 0    | 1: missing counts as `> 0` |
| 100           | missing          | NA  | 0                                       | 0    | 0                          |
| 0             | missing          | 0   | 0                                       | 0    | 0                          |
| missing       | missing          | NA  | 0                                       | 0    | 0                          |

Range check on `age` (0 to 120): a missing value gave 0 in R, Python and PSPP, so it reads as a pass.

## F7. Blank identifiers

**Status: partly reproduced.** Input: identifiers `1, 2, 2, blank, blank` (numeric) and
`A, B, B, blank, blank` (text); one-variable duplicate step from the wizard calls.

| Run                                 | Flags for the five rows |
| ----------------------------------- | ----------------------- |
| R, numeric                          | 0, 1, 1, 0, 0           |
| Python, numeric and text            | 0, 1, 1, 0, 0           |
| R, text, `na.strings = c("NA", "")` | 0, 1, 1, 0, 0           |
| R, text, default `read.csv`         | 0, 1, 1, **1, 1**       |
| PSPP, numeric and text              | 0, 1, 1, **1, 1**       |

Difference from the brief: R excludes a blank text identifier only if the analyst read it as `NA`.
With default `read.csv` it is an empty string and is flagged as a duplicate.

Stata, not executed: `replace flag = flag > 0 if !missing(unit_id)` skips blank rows, which keep the
count from `duplicates tag` (1 for two blanks, 2 for three). For composite keys only the first
variable is tested.

Source: `src/renderers/stata/renderStataDoFile.ts:484-485`;
`src/renderers/spss/renderSpssScript.ts:491-493`; `src/renderers/r/renderRScript.ts:506`;
`src/renderers/python/renderPythonScript.ts:506`.

## F8. Outlier flags that are only templates

**Status: reproduced** for SPSS syntax. Each method was rendered in all four languages from a
one-variable plan with the method set by hand.

| Method                 | SPSS syntax                                              | Stata, R, Python | Offered by the wizard |
| ---------------------- | -------------------------------------------------------- | ---------------- | --------------------- |
| `mad`                  | `NUMERIC flag`, `COMPUTE flag = 0.`; rule only a comment | executable rule  | yes                   |
| `tukey`                | `NUMERIC flag`, `COMPUTE flag = 0.`; rule only a comment | executable rule  | yes                   |
| `adjusted_boxplot`     | warning comment, no flag                                 | warning, no flag | no (`planned`)        |
| `hidiroglou_berthelot` | warning comment, no flag                                 | warning, no flag | no (`planned`)        |

Every SPSS Tukey or MAD flag is therefore 0 for all records. Stata was not executed.

Source: `src/renderers/spss/renderSpssScript.ts:631-690`.

## F9. Imputation of design variables passes validation

**Status: reproduced.** A hand-edited imputation step was pointed at each variable in turn, as a
reopened or edited plan could.

| Variable (role) | `validateCleaningPlan`           | Rendered                                              |
| --------------- | -------------------------------- | ----------------------------------------------------- |
| weight          | valid, no errors                 | all four impute it (`mice_methods["w_var"] <- "pmm"`) |
| stratum         | valid, no errors                 | all four impute it                                    |
| PSU             | valid, no errors                 | all four impute it                                    |
| identifier      | invalid, `identifier_imputation` | not rendered                                          |

The wizard's own rule filter offered imputation for `income` only, so this is a gap in plan
validation, not in the wizard. Imputation steps for other variables also use the weight as a predictor.

Source: `src/core/validation/validation.ts:198-236` (identifier only),
`src/renderers/helpers.ts:186-191` (no role check), `src/rules/ruleFilters.ts:159` and `:306`.

## F10. Editing one variable discards decisions on others

**Status: reproduced** in the browser and with the same state calls. **Fixed** in WP2: `25e208e`
(decisions stored apart from the selection) and `d02a033` (interface). The evidence below describes
the code before the fix.

- Browser (demo dictionary): untick the first duplicate-identifier rule, go back, change the type of
  `sex` from nominal to binary, continue. The rule is ticked again.
- State calls: after deselecting a rule on `a`, each of these restored it: type correction on `b`,
  manual save of `c`, manual removal of `c`, preset change.
- Selections are keyed by name (`a`, `b`); a lookup after renaming `a` to `a2` returned nothing.

Source: `src/app/App.tsx:156-197`, `src/app/state/appState.ts:189`, `:201-211`.

## F11. Work is lost on refresh and plans cannot be reopened

**Status: reproduced.**

- Browser: after a reload the app showed "Project information" and no variables. `localStorage` held
  only `data-cleaning-syntax-app.language`; there were no IndexedDB databases.
- The file input accepts `.csv,.xlsx,.xml,.dta,.sav`, not a plan. Passing an exported plan JSON to
  the CSV importer gave 0 variables and `missing_required_column`.
- Two builds of the same input gave id `synthetic-test-wizard-plan` both times (from the survey name
  only), different `createdAt`, and scripts differing at line 4, `Generation timestamp`.

Source: `src/app/App.tsx:48-57` (state in memory only), `src/app/state/appState.ts:259`, `:263`,
`src/renderers/helpers.ts:51-57`.

## F12. Household identifier checked for duplicates in person-level files

**Status: reproduced.**

Input: `household_id` and `person_id` (number within household), both role `identifier`; rows
(1,1) (1,2) (1,3) (2,1) (2,2) (2,3), which are six distinct people.

The plan had one duplicate step per variable. R, Python and PSPP flagged **all six rows** on both
flags. The combination of the two is never checked. The household demo dictionary has the same
layout. Stata was not executed.

Source: `src/rules/config/default-rules.json:296` (rule scope is `variable`, any identifier role).

## N1. Flags created twice (not in the brief)

Under `basic_validation`, `range_check_from_metadata` and `non_negative_quantity_check` both apply to
the same variables and write the same flag name. Names defined twice: household 3, agriculture 4,
livestock 5, income 6.

- R and Python overwrite the column. In these demos both conditions are identical, so counts are
  unaffected (but see below).
- PSPP: `NUMERIC: There is already a variable named flag_age_range.`
- Stata (not executed): the second `generate byte flag_age_range = ...` would stop the do-file with
  "already defined". This would stop every demo do-file under this preset.

With a dictionary minimum other than 0 the two conditions differ. For `age` valid from 15 to 120,
the second step (minimum 0) overwrites the first: ages 10, 20 and 130 gave flags 0, 0, 1 in R and
Python (executed). The breach at age 10 is lost without any message.

Source: `src/renderers/helpers.ts:77-88`, `src/rules/config/default-rules.json:104`, `:134`.

## N2. Python skip-pattern lines use bare names (not in the brief)

In the wizard route a skip-pattern step lists only the target variable, so the source variable in the
condition is not turned into `data["..."]`:

```text
~(employment_status == 1) & data["wage_income_month"].notna(),
NameError: name 'received_wage_income' is not defined        (income demo)
NameError: name 'livestock_module_applicable' is not defined (livestock demo)
```

R runs because `mutate` resolves bare names. The golden fixtures list both variables in the step, so
the golden tests do not see this.

Source: `src/renderers/python/renderPythonScript.ts:384`, `src/renderers/helpers.ts:290-304`.

## N3. Conditions can run before codes are declared (not in the brief)

Steps follow dictionary order. A skip condition on `tgt` reading `src`, listed after `tgt`, runs
before `src` has its codes declared. With `src = 9` (declared missing) the flag was 1 in R, Python
and PSPP (executed). See `docs/semantics.md`, section 2.

Source: `src/app/state/appState.ts:238-249`.

## N4. More than three declared codes (not in the brief)

For four codes the app wrote `MISSING VALUES v (96, 97, 98, 99).` PSPP: "Too many numeric missing
values. At most three individual values or one value and one range are allowed." SPSS documents the
same limit; not run in SPSS.

Source: `src/renderers/spss/renderSpssScript.ts` (`renderMissingValueDeclarations`).

## Not executed

- SPSS (no licence here). PSPP results are not evidence of SPSS behaviour.
- Stata (unavailable).
- PSPP was not used to run the demo scripts to the end: it stops at the errors shown above.
- No real survey data, and no statistical review of rule choices.
