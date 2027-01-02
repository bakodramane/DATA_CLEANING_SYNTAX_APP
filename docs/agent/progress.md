# Progress

## WP0 and WP1 (both accepted by the owner, 1 January 2027)

- `wp0-baseline`: `docs/baseline.md`, `docs/semantics.md`. F1-F6 and F8-F12 reproduced; F7 partly.
- `wp1-scripts`: scripts that run and agree; execution tests (R, Python), `verification/` kit; no
  expected failures or R/Python differences. SPSS: PSPP only. Stata: not run.

## Decisions

Confirmed by the owner, 1 January 2027 (options in `docs/semantics.md`, section 5):

- Flags are 1 breach, 0 pass, missing when a record cannot be assessed (U1, U2); blank identifiers
  are reported apart from duplicates (U4); empty or space-only text is missing (U10).
- Missingness indicators are 0 or 1 (U3). Declared codes are unknown in conditions (U6, U8), are
  not testable (U9), and give one missing flag (U7).
- Outliers need at least 20 valid values and a spread above zero (U5).
- One range flag per variable; heuristic minimum only if the dictionary gives none (U11).

## WP2. Preserve analyst decisions

- Branch `wp2-decisions`, from `wp1-scripts`: accepted by the owner, 2 January 2027. Next: WP3 from it.
- Variable IDs, overrides apart from preset defaults, derived selection, preset preview, edit
  notice, import confirmation. F10 fixed. No change to the exported plan or golden files.
- A `selected` decision also applies to a discouraged or planned rule that is not blocked; the
  interface cannot set one today. Alternative: never.

## Open questions

- SPSS and Stata have not been run: the owner is to run `verification/` and send the output.
- The exported plan's `rendererSupport` still says "supported" for SPSS and Stata (WP3).
- A hand-made plan with two range steps on a variable gives two flags with the same combined rule.
- Scripts stop when a numeric variable has a text missing code, or its value labels mix numbers
  and text.

## Current choices accepted with WP1

`createIndicators` stays false below the strict level (orchestrator advises changing it later; not
scheduled). "Rec." marks the recommended alternative.

- Weight is a default imputation predictor (alt: remove). `in a..b` is inclusive (alt: integers).
- A range containing a declared code counts as testing it, U9 (alt: only at its ends).
- Several conditions on one variable give a note (alt: require all, or any).
- SPSS recodes more than three codes that fit no range, losing the reason (alt: keep them).
- The non-negative rule alone takes dictionary limits (rec.: test only `< 0`).
- Date limits are not tested (alt: compare parsed dates). SPSS treats a column of unknown type as
  numeric (alt: no check).
- Without declaration, numeric codes are ordinary values (rec.: checks exclude them).
- Stata `pmm` uses `knn(5)`, as mice (alt: another number). Stata imputation steps share one
  chained model (alt: one per step). `mi impute` stops on missing predictors (alt: `force`; rec.:
  drop the predictor).

## Unrelated findings (not scheduled)

- The app passes no auxiliary variables, so the four mice imputation rules are never offered.
- French rule and blocked-rule texts lack accents and apostrophes; they now show in more places.
  The orchestrator recommended fixing them before WP3; the owner has not asked, so unscheduled.
- Variables with the same name are a validation error; the plan gives them one shared selection.
- On the Variables step the type and role lists are too narrow to read at 1280 px.
