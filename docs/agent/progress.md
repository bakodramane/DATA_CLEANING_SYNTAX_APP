# Progress

## WP0. Baseline

- Branch: `wp0-baseline`
- Date: 1 January 2027
- State: complete, awaiting owner acceptance
- Outputs: `docs/baseline.md`, `docs/semantics.md`. No product code, golden file or dependency change.
- F1-F6 and F8-F12 reproduced; F7 partly (R flags blank text identifiers under default `read.csv`).
- Not run: SPSS, Stata. PSPP results are an early warning only.

## Decisions

- Confirmed by the owner (1 January 2027): a flag is 1 for a breach, 0 for a pass, missing when the
  record cannot be assessed; blank identifiers are reported separately from duplicates.
- Process: evidence only in WP0, so no failing tests were added to the suite.
- `CHANGELOG.md` unchanged: it has only release headings, no "Unreleased" convention.

## Open NEEDS_STATISTICAL_REVIEW (options in `docs/semantics.md`, section 5)

- U1 compound condition settled by known parts
- U2 skip and structural checks with a blank target
- U3 missingness indicators
- U4 partly blank composite keys
- U5 outlier limits not calculable, or zero spread
- U6 declared codes in condition variables
- U7 telling structural skips from other missingness
- U8 declared codes in a target that should be skipped
- U9 conditions that test a declared code
- U10 empty or space-only text
- U11 two range rules writing one flag

## Recommended additions to WP1 (owner to agree)

- N1: two range rules write the same flag. SPSS and Stata scripts fail; R and Python lose breaches
  when the dictionary minimum is not 0.
- N2: Python skip-pattern lines use bare variable names (NameError).
- N3: a condition can run before its variable's missing codes are declared.
- N4: more than three declared codes break the SPSS syntax.

## Next

WP1 on a new branch from `wp0-baseline`. Open the WP1 session on `wp0-baseline`, so the builder agent
in `.claude/agents/` is registered.
