# Renderer Support Matrix

This matrix documents what the SPSS v18, Stata v14, R, and Python renderers
emit for each current Cleaning Plan step type. The app generates reviewable
scripts only. It does not execute scripts, inspect observation-level data, or
silently modify a dataset.

Generated comments follow the selected English/French UI language where local
renderer-comment translations exist. Executable syntax is intentionally not
translated: variable names, commands, package names, function names, citation
keys, and user-entered labels or value labels remain unchanged. Generated
scripts are UTF-8 text outputs.

Status labels, with the value used in `capabilities.ts`, the rule library and
the exported plan:

- **Supported** (`supported`, R and Python only): the script is run by
  `npm run test:exec` on synthetic data, on the versions below.
- **Generated** (`generated`, SPSS and Stata only): syntax is written for the
  step, but it has not been run in IBM SPSS or in Stata. Do not rely on it
  without checking.
- **Partial** (`partially_supported`): syntax, comments, or review notes are
  generated, but analyst review or adaptation is required.
- **Example** (`example`): commands to adapt, not a finished operation.
- **Comment only** (`comment_only`): only comment lines are written.
- **Unsupported** (`unsupported`): the renderer emits a visible warning/comment
  rather than pretending to implement the step.

These labels describe a step type. What a given script actually checks is counted
in that script, in the interface and in the summary report: each check is
**executable** (the script has the lines that create its flag), **requires
adaptation** (a review note only, or a variable to rename before its lines can run) or **unavailable** (this language cannot do
it). A check is one flag-making step for each variable it tests, or one step for
consistency and duplicate checks. Imputation, diagnosis, labels, missing-code
declarations, audit log and summary are not checks and are listed apart.

## What has been executed

| Target    | Executed with                                                                                     | When       | Not executed                   |
| --------- | ------------------------------------------------------------------------------------------------- | ---------- | ------------------------------ |
| R         | R 4.3.3, dplyr 1.1.4, haven 2.5.4, labelled 2.12.0, mice 3.16.0                                   | 2027-01-01 | other versions                 |
| Python    | Python 3.13, numpy 2.5.3, pandas 3.0.5, scikit-learn 1.10.0                                       | 2027-01-01 | other versions                 |
| SPSS v18  | GNU PSPP 2.0.0 only, which is not SPSS: checks of flags, missing codes, wrapped lines and the kit | 2027-01-01 | IBM SPSS, including imputation |
| Stata v14 | nothing                                                                                           | not run    | Stata v14 or any other         |

The application reads the same facts from `src/renderers/verification.ts`.

`verification/` is the kit for checking the SPSS and Stata checks with licences.

## Matrix

| Step type                   | SPSS v18     | Stata v14    | R            | Python       | Notes                                                                                                                                                                                                                                                       |
| --------------------------- | ------------ | ------------ | ------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import_declaration`        | Unsupported  | Unsupported  | Unsupported  | Unsupported  | Import source metadata is preserved in the Cleaning Plan and exported JSON, not as executable syntax.                                                                                                                                                       |
| `variable_label`            | Generated    | Generated    | Supported    | Partial      | Python stores labels in dictionaries because pandas has no native SPSS/Stata-style label metadata.                                                                                                                                                          |
| `value_label`               | Generated    | Generated    | Supported    | Partial      | Python stores value labels in dictionaries for analyst review.                                                                                                                                                                                              |
| `missing_value_declaration` | Generated    | Partial      | Supported    | Supported    | SPSS declares user-missing values; Stata uses `mvdecode` for numeric codes and blanks declared codes in text variables, and warns for extended missing values; R/Python recode declared codes to missing values.                                            |
| `range_check`               | Generated    | Generated    | Supported    | Supported    | Three-valued flags for numeric limits; limits on text or non-numbers (dates) give a review note and no flag. Source values are not changed.                                                                                                                 |
| `domain_check`              | Generated    | Generated    | Supported    | Supported    | Renderers create flag variables from explicit allowed values, value labels, and declared missing codes.                                                                                                                                                     |
| `structural_missing_check`  | Partial      | Partial      | Partial      | Partial      | Rendered as review flags or warning comments. Structural missing values are not imputed or recoded automatically.                                                                                                                                           |
| `skip_pattern_check`        | Partial      | Partial      | Partial      | Partial      | Rendered as routing-violation flags when the condition is supported (see methodology); otherwise a review note.                                                                                                                                             |
| `consistency_check`         | Partial      | Partial      | Partial      | Partial      | Rendered only for a supported condition; otherwise a review note. Complex consistency edits remain reviewer work.                                                                                                                                           |
| `duplicate_id_check`        | Generated    | Generated    | Supported    | Supported    | On the chosen record key only: a duplicate flag (missing when a key part is blank) and a missing-key flag; each identifier: a blank flag. Nothing is deleted.                                                                                               |
| `recode`                    | Unsupported  | Unsupported  | Unsupported  | Unsupported  | General recoding is outside the current renderer path.                                                                                                                                                                                                      |
| `derived_variable`          | Unsupported  | Unsupported  | Unsupported  | Unsupported  | Derived-variable creation is outside the current renderer path.                                                                                                                                                                                             |
| `outlier_flag`              | Partial      | Generated    | Supported    | Supported    | Tukey and MAD flags, type 7 quartiles, at least 20 valid values and a spread above zero. Advanced methods warn and do not treat values.                                                                                                                     |
| `outlier_treatment`         | Unsupported  | Unsupported  | Unsupported  | Unsupported  | No renderer deletes, caps, or winsorises outliers automatically.                                                                                                                                                                                            |
| `missingness_diagnosis`     | Generated    | Generated    | Supported    | Supported    | Summaries, and 0/1 indicators unless the plan sets `createIndicators` to false.                                                                                                                                                                             |
| `imputation`                | Example      | Example      | Example      | Example      | SPSS depends on module availability. Stata runs one `mi impute chained` after all checks. R and Python emit examples without pooled inference; Python uses IterativeImputer. Hot deck is not implemented: the script and a warning say what is run instead. |
| `audit_log`                 | Comment only | Comment only | Comment only | Comment only | Only comment lines with audit guidance; no audit table is created.                                                                                                                                                                                          |
| `summary_report`            | Partial      | Partial      | Partial      | Partial      | Rendered as simple summaries or comments; publication-ready reports remain a reviewer task.                                                                                                                                                                 |

## Known Limitations

- Generated syntax must be reviewed before use in production.
- The renderers do not execute code and do not inspect or profile
  observation-level records.
- Structural missing, skip-pattern and consistency steps run only for supported
  conditions (`docs/methodology.md`). Other text becomes a review note marked as
  requiring adaptation, and no flag variable is created.
- Output names are limited to 32 characters and listed in each script header.
  Data columns absent from the dictionary are not checked for name clashes.
- More than three declared missing codes are written for SPSS as a range where
  that is exact, otherwise recoded (see `docs/methodology.md`).
- The exported plan carries its own `rendererSupport` values from the rule
  library. Plans exported by v0.9.0 still say `supported` for SPSS and Stata;
  they are read unchanged.
- The four MICE rules and the hot-deck and regression rules give examples. SPSS
  (`METHOD=AUTO`) and Python (`IterativeImputer`) do not run the method in the
  rule name.
- R imputation copies use plain names when a variable name needs backticks.
- Imputation of identifier, weight, stratum and sampling-unit variables is
  refused by plan validation and by every renderer.
- Consistency checks are rendered only when the plan provides a simple flag
  condition. The app does not choose advanced edit or statistical models.
- Outlier flags do not delete, cap, winsorise, or set values to missing.
- Flags are 1, 0 or missing (`docs/methodology.md`).
- Imputation examples protect identifiers and block structural missing values.
  Categorical imputation requires extra review of coding, category prevalence,
  and model fit.
- Stata extended missing values require review because ordinary `mvdecode`
  examples are not a full extended-missing semantics model.
- Stata value labels need integer (or `.a` to `.z`) codes on a numeric variable.
  Other labels appear only in a comment.
- A numeric variable with a text missing code, or with both numeric and text
  value labels, gives scripts that stop with a type error.
- Python label and value-label support is metadata-dictionary based; pandas does
  not preserve native SPSS/Stata labels.

## Regression Protection

Full-file golden tests cover representative household, agricultural, and
structural-missing Cleaning Plans for all four languages. These tests compare
complete generated scripts with stable expected files so changes to comments,
warnings, syntax structure, and safety guarantees are intentional.

The golden tests also check that unsupported steps are visible, partial support
produces warnings, records are not silently deleted, outliers are not silently
treated, identifiers are not imputed, and structural missing values are blocked
from imputation examples.

Language-aware renderer tests additionally compare English and French outputs
with full-line comments removed, so executable lines remain stable while
comment text changes. They also verify that citation keys, variable names, and
source value labels remain unchanged, and that unsupported-step comments appear
in French when French is selected.
