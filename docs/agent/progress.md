# Progress

## Accepted

- WP0 and WP1 (1 January 2027). `wp0-baseline`: `docs/baseline.md`, `docs/semantics.md`.
  `wp1-scripts`: scripts that run and agree; R and Python execution tests; `verification/` kit.
- WP2 (2 January 2027). `wp2-decisions`: analyst decisions kept through edits and preset changes.
  A `selected` decision also applies to a discouraged or planned rule that is not blocked; the
  interface cannot set one today. Alternative: never.

## WP3. Honest outputs and stronger checks: accepted by the owner, 2 January 2027

- Next: WP4, from `wp3-honest-outputs`. Counts: `7b0de62`, `dfb6fd5`, `775623f`,
  `df86b69`. Build id, CSP, network: `9c42ed9`. Offline: `f9090b4`. CI: `558cc7e`. Docs and
  acceptance test: `920ae3f`, then screenshots.
- CI has not run on GitHub. Its execution job passed locally in an `ubuntu:24.04` container.
- An open tab reloads on an update and loses unsaved work (rarely keeps the old version until its
  next load). Documented, unchanged. Orchestrator recommends asking first, in WP4; owner undecided.
- For WP4:
  - `build/buildId.ts` gives the app version in exports (`metadata.appBuild`, optional).
  - Script headers carry a generation time; plan `createdAt` changes on each rebuild (F11).
  - The CSP blocks other origins, inline styles and `eval`. `npm run test:production` checks it.
  - Keep the offline tests green. A renderer must record each check (`src/renderers/coverage.ts`).

## Decisions confirmed by the owner, 1 January 2027 (`docs/semantics.md`, section 5)

- Flags are 1 breach, 0 pass, missing when a record cannot be assessed (U1, U2); blank identifiers
  are reported apart from duplicates (U4); empty or space-only text is missing (U10).
- Missingness indicators are 0 or 1 (U3). Declared codes are unknown in conditions (U6, U8), are
  not testable (U9), and give one missing flag (U7).
- Outliers need at least 20 valid values and a spread above zero (U5).
- One range flag per variable; heuristic minimum only if the dictionary gives none (U11).

## Open questions

- SPSS and Stata have not been run: the owner is to run `verification/` and send the output.
- A hand-made plan with two range steps on a variable gives two flags with the same combined rule.
- Scripts stop when a numeric variable has a text missing code, or mixed value labels.

## Current choices accepted with WP1 ("rec." marks the recommended alternative)

- `createIndicators` stays false below the strict level (orchestrator advises changing it later).
- Weight is a default imputation predictor (alt: remove). `in a..b` is inclusive (alt: integers).
- A range containing a declared code counts as testing it, U9 (alt: only at its ends). Several
  conditions on one variable give a note (alt: require all, or any).
- SPSS recodes more than three codes that fit no range, losing the reason (alt: keep them).
- The non-negative rule alone takes dictionary limits (rec.: test only `< 0`).
- Date limits are not tested (alt: compare parsed dates). SPSS treats a column of unknown type as
  numeric (alt: no check). Undeclared numeric codes are ordinary values (rec.: exclude them).
- Stata `pmm` uses `knn(5)`, as mice (alt: another). Stata imputation steps share one chained
  model (alt: one per step). `mi impute` stops on missing predictors (alt: `force`; rec.: drop).

## Unrelated findings (not scheduled)

- The app passes no auxiliary variables, so the four mice imputation rules are never offered.
- Older French texts lack accents and apostrophes. Many renderer warnings show in English in the
  French interface.
- Example plans in `src/core/fixtures` claim "supported" everywhere; the app does not use them.
- Same-named variables are a validation error and share one selection. On the Variables step the type and role lists are too narrow to read at 1280 px.
