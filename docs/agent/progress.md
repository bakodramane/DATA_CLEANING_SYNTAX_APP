# Progress

## Accepted

- WP0 and WP1 (1 January 2027). `wp0-baseline`: `docs/baseline.md`, `docs/semantics.md`.
  `wp1-scripts`: scripts that run and agree; R and Python execution tests; `verification/` kit.
- WP2 (2 January 2027). `wp2-decisions`: analyst decisions kept through edits and preset changes.
  A `selected` decision also applies to a discouraged or planned rule that is not blocked; the
  interface cannot set one today. Alternative: never.

## WP3. Honest outputs and stronger checks: accepted by the owner, 2 January 2027

- `7b0de62`..`920ae3f`. A renderer records each check (`src/renderers/coverage.ts`).

## WP4. Save, reopen, recover: accepted by the owner, 2 January 2027

- `wp4-save-work`: `c04c95b`..`8a4e8fa`, then fixes. Acceptance tests: `docs/project-file.md`.
- Decisions: autosave in IndexedDB, one copy per tab, 5 copies (not counted without Web Locks), 30
  days; "Start afresh" deletes nothing; after deletion autosave stays off until asked for, a new
  project or reload; pasted text kept only if it reads as a dictionary; updates wait (owner asked).
- Current choice accepted with WP4: a v0.9.0 plan's differences from the preset become analyst
  decisions, listed on opening (alt: apply preset defaults and only list the differences).
- Limit: a half-filled manual variable is not in the project file; Open/New discards it unasked.
- Next: WP5 from `wp4-save-work`; first the owner agrees a proposal (results format, report outline).
- Not run: CI on GitHub (never); the update from published v0.9.0 (a stand-in was tested).
- WP5 needs project ID (plan `id` is `project-<projectId>`), `metadata.projectRevision` and
  `metadata.contentFingerprint` (also in script headers); match both revision and fingerprint.

## WP5. Local results and a basic report: in progress

- `wp5-results-report`. Proposal (`docs/results-proposal.md`) agreed by the owner on 2 January 2027:
  D1-A, D2-A, D3-A, D4-A, D5-A.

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
- Unused example plans in `src/core/fixtures` claim "supported" everywhere.
- Same-named variables are a validation error and share one selection. The Variables step's type
  and role lists are too narrow to read at 1280 px.
