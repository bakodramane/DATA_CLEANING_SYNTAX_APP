# Progress

## WP0. Baseline

- Branch: `wp0-baseline`
- Date: 1 January 2027
- State: accepted by the owner, 1 January 2027
- Outputs: `docs/baseline.md`, `docs/semantics.md`. No product code, golden file or dependency change.
- F1-F6 and F8-F12 reproduced; F7 partly (R flags blank text identifiers under default `read.csv`).
- Not run: SPSS, Stata. PSPP results are an early warning only.

## Decisions

- Confirmed by the owner (1 January 2027): a flag is 1 for a breach, 0 for a pass, missing when the
  record cannot be assessed; blank identifiers are reported separately from duplicates.
- Process: evidence only in WP0, so no failing tests were added to the suite.
- `CHANGELOG.md` unchanged: it has only release headings, no "Unreleased" convention.

Confirmed by the owner (1 January 2027), options listed in `docs/semantics.md`, section 5:

- U1 C: a certain breach is 1; never 0 from incomplete input; otherwise missing.
- U2 A: blank target is 0 when the condition is known, missing when it is not.
- U3 A: missingness indicators are always 0 or 1, outside the flag rule and breach totals.
- U4 A: partly blank composite key gives a missing duplicate flag and a missing-identifier flag.
- U5 A: outlier limits not calculable or zero spread give a missing flag, with a note.
- U5 minimum (1 January 2027): fewer than 20 valid observations gives a missing flag with a note.
  To be implemented in WP1 task 4.
- U6 A: declared codes in a condition variable are unknown, so the flag is missing.
- U7 A: one missing flag; "not applicable" counted only where the plan has a validated condition.
- U8 A: a declared code in a target that should be skipped is no substantive answer (0).
- U9 A: conditions that test a declared code are not generated; a review note is raised.
- U10 A: empty or space-only strings are missing in all four languages.
- U11 A: one range flag per variable using dictionary limits; heuristic minimum only if none given.

## Agreed as part of WP1

- N1: two range rules write the same flag. SPSS and Stata scripts fail; R and Python lose breaches
  when the dictionary minimum is not 0.
- N2: Python skip-pattern lines use bare variable names (NameError).
- N3: a condition can run before its variable's missing codes are declared.
- N4: more than three declared codes break the SPSS syntax.

## WP1. Scripts that run and agree

- Branch: `wp1-scripts`
- State: in progress
- Tasks: (1) execution harness and F3; (2) typed condition model and plan protections; (3) output
  names; (4) the flag rule in all check types; (5) SPSS and Stata kit, documentation, closing.
- Task 1 done: `npm run test:exec`, F3 fixed.
- Task 2 done: typed condition model (F1, F2, F5, N2, U9), design-variable protection (F9),
  declarations before reading steps (N3). The script-failure list is empty.
  `tests/exec/expected-failures.ts` lists F6 differences between R and Python (skip-pattern flags),
  owned by task 4; it must be empty when the package closes.
- Condition text is the only stored form; no plan schema change.
- Task 3 done: one output-name map (F4), one range check per variable (N1, U11), SPSS missing
  codes (N4), reserved names.
- Task 4 done: the flag rule in all check types (F6, F7, F8; U1-U8, U10). Expected failures and
  differences are empty. R, Python and PSPP are executed; Stata and SPSS are not.

### NEEDS_STATISTICAL_REVIEW

- Weight as a default predictor in the R, Python and Stata imputation examples: kept as today.
  Alternative: remove it from the predictors.
- `in a..b` is read as an inclusive interval. Alternative: whole numbers only.
- A range that contains a declared missing code is treated as testing it (U9). Alternative: reject
  only when an end of the range is a code.
- Several different conditions on one variable give a review note. Alternatives: require all, or any.
- SPSS with more than three codes that do not fit a range and one value: codes are recoded to
  system missing or blank, losing the reason (N4). Alternative: keep the values and add the
  exclusion to every check.
- The non-negative rule, selected alone, also takes the dictionary limits (U11). Alternative:
  it tests only `< 0`.
- Date limits are not tested (review note). Alternative: parse the column and compare dates.
- A column of unknown type is treated as numeric by the SPSS syntax, with a warning. Alternative:
  generate no check.
- Without the declaration step, numeric declared codes are ordinary values in all four languages.
  Alternative: every check excludes the codes itself.
- Missingness indicators follow `createIndicators`, which wizard plans set to false below the
  strict level, so most now make none. Alternative: switch the rule's default on.
