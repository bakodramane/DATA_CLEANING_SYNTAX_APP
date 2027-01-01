# Progress

## WP0. Baseline

- Branch: `wp0-baseline`
- Date: 1 January 2027
- State: accepted by the owner, 1 January 2027
- Outputs: `docs/baseline.md`, `docs/semantics.md`. No product code, golden file or dependency change.
- F1-F6 and F8-F12 reproduced; F7 partly (R flags blank text identifiers under default `read.csv`).
- Not run: SPSS, Stata. PSPP results are an early warning only.

## Decisions

Confirmed by the owner, 1 January 2027 (options in `docs/semantics.md`, section 5):

- Flags are 1 breach, 0 pass, missing when a record cannot be assessed (U1, U2); blank identifiers
  are reported apart from duplicates (U4); empty or space-only text is missing (U10).
- Missingness indicators are 0 or 1 (U3). Declared codes are unknown in conditions (U6, U8), are
  not testable (U9), and give one missing flag (U7).
- Outliers need at least 20 valid values and a spread above zero (U5).
- One range flag per variable; heuristic minimum only if the dictionary gives none (U11).
- WP1 also covers N1-N4 (two range rules, Python skip names, read before declaration, SPSS codes).

## WP1. Scripts that run and agree

- Branch: `wp1-scripts`
- State: accepted by the owner, 1 January 2027.
- Done: execution tests (R, Python), typed conditions and plan protections, output names, the flag
  rule, Stata/SPSS/Python leftovers, `verification/` kit, documentation.
- Expected failures and R/Python differences: none. SPSS: PSPP only. Stata: not run.
- Next: WP2 from `wp1-scripts`.

## Open questions

- SPSS and Stata have not been run: the owner is to run `verification/` and send the output.
- The exported plan's `rendererSupport` still says "supported" for SPSS and Stata (WP3).
- A hand-made plan with two range steps on a variable gives two flags with the same combined rule.
- Scripts stop when a numeric variable has a text missing code, or its value labels mix numbers
  and text.

## Current choices accepted with WP1

`createIndicators` stays false below the strict level. "Recommended": the orchestrator advises
changing it later; the owner did not take this up, and it is not scheduled work.

- Weight is a default imputation predictor. Alternative: remove it.
- `in a..b` is inclusive. Alternative: whole numbers only.
- A range containing a declared code counts as testing it (U9). Alternative: only at its ends.
- Several conditions on one variable give a note. Alternatives: require all, or any.
- SPSS recodes more than three codes that fit no range, losing the reason. Alternative: keep them.
- The non-negative rule alone takes dictionary limits. Alternative (recommended): test only `< 0`.
- Date limits are not tested. Alternative: compare parsed dates.
- SPSS treats a column of unknown type as numeric. Alternative: no check.
- Without declaration, numeric codes are ordinary values. Alternative (recommended): checks
  exclude them.
- Stata `pmm` uses `knn(5)`, as mice uses 5 donors. Alternative: `knn(1)` or another number.
- Stata imputation steps share one chained model. Alternative: one model per step.
- Stata `mi impute` stops if a predictor has missing values. Alternatives: `force`, or drop the
  predictor (dropping is recommended).
