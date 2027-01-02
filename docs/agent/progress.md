# Progress

## Accepted

- WP0 and WP1 (1 January 2027). `wp0-baseline`: `docs/baseline.md`, `docs/semantics.md`.
  `wp1-scripts`: scripts that run and agree; R and Python execution tests; `verification/` kit.
- WP2 (2 January 2027). `wp2-decisions`: analyst decisions kept through edits and preset changes.
  A `selected` decision also applies to a discouraged or planned rule that is not blocked; the
  interface cannot set one today. Alternative: never.

## WP3. Honest outputs and stronger checks: accepted by the owner, 2 January 2027

- Commits `7b0de62` to `920ae3f`. `npm run test:production` checks the CSP and offline use; a
  renderer must record each check (`src/renderers/coverage.ts`).

## WP4. Save, reopen, recover: complete, awaiting owner acceptance (2 January 2027)

- Branch `wp4-save-work`. Identity and project file: `c04c95b`, `f2f164a`, `095a465`. Screens:
  `62f713b`, `124cd31`. Autosave, recovery, deletion, update prompt: the commit adding this entry.
- Acceptance tests are mapped in `docs/project-file.md`. Decisions: autosave in IndexedDB, one copy per tab, 5 copies and 30 days; "Start afresh" deletes
  nothing; after deletion autosave stays off until asked for, a new project or a reload; pasted text
  is stored only when it reads as a dictionary; updates wait for the analyst (owner's request).
- NEEDS_STATISTICAL_REVIEW: a v0.9.0 plan's differences from the preset become analyst decisions,
  listed on opening. Alternative: apply preset defaults and only list the differences.
- Not run: CI on GitHub (never); the update from published v0.9.0 (a stand-in was tested).
- WP5 needs, from the plan and script headers: project ID (`id` is `project-<projectId>`),
  `metadata.projectRevision` with `metadata.contentFingerprint`; match both revision and fingerprint.

## Decisions confirmed by the owner, 1 January 2027 (`docs/semantics.md`, section 5)

- Flags 1, 0 or missing; indicators 0 or 1; declared codes unknown and not testable; outliers need
  20 valid values; one range flag per variable (U1 to U11).

## Open questions

- SPSS and Stata have not been run: the owner is to run `verification/` and send the output.
- A hand-made plan with two range steps on a variable gives two flags with the same combined rule.
- Scripts stop when a numeric variable has a text missing code, or mixed value labels.

## Current choices accepted with WP1 ("rec." marks the recommended alternative)

- `createIndicators` stays false below strict (advice: change later). Weight is a default
  imputation predictor (alt: remove). `in a..b` is inclusive (alt: integers).
- A range containing a declared code counts as testing it, U9 (alt: only at its ends). Several
  conditions on one variable give a note (alt: require all, or any).
- SPSS recodes more than three codes that fit no range, losing the reason (alt: keep them).
- The non-negative rule alone takes dictionary limits (rec.: test only `< 0`).
- Date limits are not tested (alt: compare parsed dates). SPSS treats a column of unknown type as
  numeric (alt: no check). Undeclared numeric codes are ordinary values (rec.: exclude them).
- Stata `pmm` uses `knn(5)`, as mice (alt: another). Stata imputation steps share one chained
  model (alt: one per step). `mi impute` stops on missing predictors (alt: `force`; rec.: drop).

## Unrelated findings (not scheduled)

- No auxiliary variables are passed, so the four mice imputation rules are never offered.
- Older French texts lack accents. Many renderer warnings show in English in the French interface.
- Example plans in `src/core/fixtures` claim "supported" everywhere; the app does not use them.
- Same-named variables are a validation error and share one selection. On the Variables step the type and role lists are too narrow to read at 1280 px.
