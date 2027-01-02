# Progress

## Accepted

- WP0 and WP1 (1 January 2027). `wp0-baseline`: `docs/baseline.md`, `docs/semantics.md`.
  `wp1-scripts`: scripts that run and agree; R and Python execution tests; `verification/` kit.
- WP2 (2 January 2027). `wp2-decisions`: analyst decisions kept through edits and preset changes; a
  `selected` one also applies to a discouraged or planned rule not blocked (alt: never).

## WP3. Honest outputs and stronger checks: accepted by the owner, 2 January 2027

- `7b0de62`..`920ae3f`. A renderer records each check (`src/renderers/coverage.ts`).

## WP4. Save, reopen, recover: accepted by the owner, 2 January 2027

- `wp4-save-work`: `c04c95b`..`8a4e8fa`, then fixes. Acceptance tests: `docs/project-file.md`.
- Decisions: autosave in IndexedDB, one copy per tab, 5 copies, 30 days; "Start afresh" deletes
  nothing; after deletion it stays off until asked; pasted text kept only if a dictionary.
- Accepted choice: a v0.9.0 plan's differences from the preset become listed analyst decisions
  (alt: apply preset defaults and only list them).
- Limit: a half-filled manual variable is not in the project file; Open/New discards it unasked.
- Not run: CI on GitHub; the update from published v0.9.0 (stand-in tested). WP5 needs project ID (plan `id` is `project-<projectId>`), `metadata.projectRevision` and
  `metadata.contentFingerprint` (also in script headers); match both revision and fingerprint.

## WP5. Local results and a basic report: in progress

- `wp5-results-report`. Proposal (`docs/results-proposal.md`) agreed by the owner on 2 January 2027:
  D1-A, D2-A, D3-A, D4-A, D5-A.
- WP5-1 done (F12): record unit and key, comparison rules, project schema 2. Next: results script,
  importer, review outcomes, report. Open: key variables are not newly excluded from imputation.

## Decisions confirmed by the owner, 1 January 2027 (`docs/semantics.md`, section 5)

- Flags 1, 0 or missing; indicators 0 or 1; declared codes unknown and not testable; outliers need
  20 valid values; one range flag per variable (U1 to U11).

## Open questions

- SPSS and Stata have not been run: the owner is to run `verification/` and send the output.
- Two hand-made range steps on a variable give two identical flags. Scripts stop when a numeric
  variable has a text missing code, or mixed value labels.

## Current choices accepted with WP1 ("rec." marks the recommended alternative)

- `createIndicators` false below strict (advice: change). Weight is a default imputation
  predictor (alt: remove). `in a..b` is inclusive (alt: integers).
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
- Older French texts lack accents; many renderer warnings show in English in French. Unused example
  plans in `src/core/fixtures` claim "supported" everywhere.
- Same-named variables are a validation error and share one selection. The Variables step's type
  and role lists are too narrow to read at 1280 px.
