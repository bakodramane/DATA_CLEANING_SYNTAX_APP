# Brief: Data Cleaning Syntax Generator, open-source app work

## 1. Context and goal

Repository: bakodramane/DATA_CLEANING_SYNTAX_APP, main at commit 2b5fedd, package v0.9.0. It is an offline-first React, Vite, and TypeScript Progressive Web App. It turns survey metadata into a language-neutral Cleaning Plan and renders reviewable syntax for SPSS v18, Stata v14, R, and Python, in English and French.

Users are statisticians and data managers, many in national statistical offices with confidential microdata, limited connectivity, and limited programming experience. They will often run a generated script without being able to spot that it is wrong. The owner, Dramane, is a survey statistician and decides all methodological questions.

Goal: make the free app trustworthy from import to report. Generated scripts run, the four languages agree, analyst decisions survive edits and restarts, and every output says plainly what was and was not checked.

This brief covers the free, open-source app only. Section 6 lists what to leave alone.

## 2. Read first

README.md, CONTRIBUTING.md, CHANGELOG.md, and in docs/: architecture.md, methodology.md, renderer-support-matrix.md, importer-support-matrix.md, official-statistics-review.md, offline-mode.md, release-checklist.md. Then src/app/App.tsx, src/app/state/appState.ts, src/core, src/rules, src/importers, src/renderers, and tests.

In a multi-agent session, the builder reads the parts its task needs, and the orchestrator does not read this list.

## 3. Principles

1. The Cleaning Plan is the single source of truth. Renderers read only the plan.
2. src/core, src/rules, and src/renderers stay deterministic and make no network calls. src/core uses no browser APIs.
3. Offline and private. No backend, telemetry, analytics, or remote logging. Observation-level records never enter app state.
4. Flag, never silently change. No script deletes, caps, recodes, or imputes without a recorded analyst decision. Declaring documented missing codes, as the app does now, is allowed.
5. Protections for identifiers, structural missingness, and survey design variables (weight, stratum, PSU) hold on every route into a plan: presets, manual choices, and reopened files.
6. Report capability honestly. A comment or template is never presented as an executed check, and a check that did not run never looks like a check that found nothing.
7. Every new interface string, report label, and generated comment exists in English and French. Variable names, commands, and user-entered labels stay as they are.
8. Generated syntax targets SPSS v18 and Stata v14.
9. Few dependencies, permissively licensed. Ask before adding one to the app itself.
10. Synthetic data only. No institutional names, logos, or confidential material in the repository.

## 4. How to work

- One package per branch, in order. Use conventional commits.
- Commit locally. Push a package branch only after the owner says yes to that push in the session, because the repository is public. Never push to main, tag, or deploy. Leave LICENSE and the copyright notice unchanged.
- For each fault, write a failing test first, then fix it. If a fault does not reproduce, say so and move on.
- Before reporting, run: npm run format, npm run lint, npm test, npm run build, npm run test:e2e, npm audit --omit=dev.
- Golden files record current output, including its faults. Update them only for an intended change, and explain each one in the commit message.
- Update the changelog, affected documentation, and support matrices together with the code.
- Mark methodological choices NEEDS_STATISTICAL_REVIEW, take the most conservative option, list the alternatives, and continue.
- Stop and ask when a change would break reading of an existing exported plan, weaken a protection, add a runtime dependency, or need a network call.

## 5. Work packages

### WP0. Baseline (no product code changes)

A run on 1 January 2027 found all checks passing (159 unit tests, 9 browser tests) and the faults below. The cause of the gap is that golden tests compare script text and never execute it.

Reproduce each fault and record the evidence in docs/baseline.md:

- F1. Skip and structural conditions are free text, copied unchanged into executable code. The built-in demo dictionary contains `employment_status in 1..4`, so its R and Python scripts fail to parse. A CSV entry such as "Ask if respondent is employed" breaks all four scripts, yet the plan validates with no issue.
- F2. Python compound conditions lack brackets: `data["sales_value"] > 0 & data["production_qty"] <= 0` raises a TypeError. See the agriculture golden file.
- F3. The R imputation example fails in mice when a categorical variable carries value labels (seen with mice 3.16.0, labelled 2.12.0).
- F4. Stata names can exceed 32 characters, for example `flag_wage_income_structural_missing` (35). Truncation is applied to consistency and duplicate flags only, with no check for collisions.
- F5. Stata conditions use `&&` and `||`. The documented operators are `&` and `|`.
- F6. Languages disagree when a condition variable is missing. In the structural-missing plan, the records with employment_status missing and wage_income present are flagged by Python, left NA by R, and given 0 by SPSS syntax. Stata treats missing as larger than any number, so `sales_value > 0` is true for a missing value.
- F7. SPSS duplicate checks flag records with a blank identifier; R and Python exclude them. In Stata, the flag for blank identifiers keeps the raw count from `duplicates tag`.
- F8. SPSS MAD outlier flags are created and set to 0 while the threshold line is only a comment. Check the other outlier methods for the same problem.
- F9. validateCleaningPlan blocks imputation of identifiers and accepts imputation of a variable with the weight role. Check stratum and PSU too.
- F10. In App.tsx, type or role correction, manual save, manual removal, and preset change each rebuild the whole selection map and discard decisions on other variables. Selections are keyed by variable name.
- F11. A refresh loses all work, and an exported plan cannot be reopened. The plan id comes from the survey name, createdAt changes on every rebuild, and scripts embed the generation time.
- F12. household_id is checked for duplicates in person-level files, where repeats are expected.

Also write docs/semantics.md: for each check type and language, how declared missing codes, system missing values, and structural skips are treated today, and how they will be treated under this rule, confirmed by the owner on 1 January 2027:

> A flag is 1 for a breach, 0 for a pass, and missing when the record cannot be assessed because a variable the check needs is missing.

Most checks today give 0 to a record they could not assess, so this changes current output. Blank identifiers are reported as missing identifiers, separately from duplicates. Record how each language handles a missing flag in later commands. Stata, for example, reads a missing value as true in `if flag`.

Stop after WP0 and report. Name any check type where the rule is unclear.

### WP1. Scripts that run and agree

Build:

- A small typed condition model: comparison of a variable with a value or another variable, set and range membership, missing tests, and, or, not. Parse the notations already used in the demo dictionaries and importers. Validate against the plan's variables and types.
- Text that does not parse becomes a visible review note and is counted as "requires adaptation". It never reaches executable code. Keep the original text in the plan so that older exports still load.
- One translation per language from the typed model, following docs/semantics.md, with correct brackets and documented operators.
- The confirmed flag rule in every check type. Any count or filter on a flag tests for the value 1 explicitly, and each script header explains the three flag values.
- Language-aware output names: within the Stata limit, unique within the script, never colliding with a variable in the data, and listed in the script header against the rule they belong to.
- No flag variable for a check that is only a template. Either implement it or emit a review note.
- Design-variable protection in plan validation, matching the existing rule filters.
- An R imputation example that runs with labelled variables.
- An execution test harness: run generated R and Python scripts on small synthetic files and compare flag counts with expected values. Use pinned versions, and keep it separate from the fast unit tests. If R or Python is missing, install it in a cloud session, or ask the owner to install it on their own computer.
- A manual verification kit for SPSS and Stata, which need licences: data files, expected counts, and one script per package for the owner to run. PSPP may be used as an early warning and must be labelled as PSPP, never as SPSS.

Acceptance:

- Every built-in demo dictionary, under every preset, gives R and Python scripts that run without error.
- R and Python give identical flag counts on every fixture, including missing values, range limits, and blank identifiers.
- A record that cannot be assessed has a missing flag, and is counted neither as a breach nor as a pass.
- "Ask if respondent is employed" gives a review note in all four languages and no executable line.
- No generated Stata name exceeds 32 characters, and no two collide.
- A plan that imputes a weight, stratum, PSU, or identifier is rejected.

### WP2. Preserve analyst decisions

Build:

- Stable internal variable IDs, independent of names.
- Overrides stored separately from preset defaults, with three states per variable and rule: no decision, selected, deselected.
- After an edit, addition, or removal, recheck only affected rules, and list any decision that no longer applies, with the reason.
- A preview before a preset change. Keeping the analyst's overrides is the default.

Acceptance:

- Deselect a rule on A, edit B, add C, remove C: A stays deselected.
- Rename a variable: its decisions survive.
- Change A so that a selected rule no longer applies: the rule is blocked, explained, and listed.
- Protections hold under every combination of preset and override.

### WP3. Honest outputs and stronger checks

Build:

- Per language, counts of checks that are executable, require adaptation, or are unavailable, with reasons, in the syntax preview, export step, and summary.
- A summary that separates preset defaults, analyst overrides, and final decisions, titled "Cleaning plan · checks not run", with a French equivalent.
- In the renderer support matrix, a record of which targets were executed, on which version, and when. Correct any "Supported" entry that WP1 showed to be wrong.
- CI steps for format, lint, browser tests against the production build, an offline reload test, and the R and Python execution tests. They take effect once pushed, so also run each command locally.
- A Content Security Policy that blocks external connections, and a test that the full workflow makes none.
- A visible build identifier (version, short commit, date), also written into exports. Refresh the README and roadmap to the current version.

Acceptance:

- No output presents a comment-only step as a completed check.
- The app reopens offline from a production build in an automated test.

### WP4. Save, reopen, and recover a project

Build:

- An editable project file, separate from the generated plan, holding: schema, app, and rule-library versions, stable project ID, revision number, fixed creation time, language, preset, targets, variables with sources, manual variables, overrides, import warnings, and review history.
- Published JSON Schemas with migration between versions. Opening a v0.9.0 plan lists the choices that cannot be recovered.
- Validation of every opened file as untrusted input: schema, size limit, protections, and text shown as text only.
- Local autosave, a recovery prompt, and a clear control to delete stored data.

Acceptance:

- A project with imported and manual variables, overrides, and a French interface reopens offline unchanged.
- An invalid file is refused and current work is untouched.
- The same saved revision always produces identical plan and script content, apart from one clearly marked generation-time line.
- A refresh during review offers to restore the session.

### WP5. Local results and a basic report

First propose the results file format and report outline, and wait for the owner's agreement.

Build:

- A record unit for the project (household, person, plot, or other) and a single or composite identifier key, used for duplicate checks and denominators. This resolves F12.
- An R script, run by the analyst on their own computer, that writes a small results file: project ID, plan revision, versions, run ID, dataset fingerprint (row count and a hash of variable names, no values), and for each rule the status and the eligible, excluded, and flagged counts. Counts are unweighted and labelled so.
- An importer that refuses mismatched revisions, duplicate entries, and impossible counts, and distinguishes skipped, failed, unavailable, and zero flags.
- A user-set minimum cell size, applied to counts in the report.
- One standard report in English and French, in Markdown and self-contained HTML. Verified corrections and unresolved cases are recorded separately. A flag alone never becomes a correction.

Acceptance, in both languages: a synthetic file of 100 agricultural records, with area in hectares and 999 as unknown. Exclude 15 non-growers and 5 records with missing values. Four of the remaining 80 have harvested area above planted area for the same crop, plot, and season. The report states: 4 of 80 eligible records flagged (5%), 20 excluded, corrections unverified. A results file from another project is refused.

### WP6. Accessibility, documentation, and provenance

- Automated accessibility checks and keyboard operation on every wizard step, in both languages.
- User guide sections for new features in English and French.
- SECURITY.md and a short privacy statement that match what the app does.
- THIRD_PARTY_NOTICES for dependencies.
- docs/provenance.md: source, author where known, and licence of each rule, citation, example, and document, with unknowns marked UNKNOWN. Use the git history and file contents only. Record facts and draw no conclusion about ownership.
- Updated release checklist, including the SPSS and Stata verification.

## 6. Outside this brief

AI features of any kind, including provider interfaces, placeholders, and prompts. Comparison of survey rounds or carrying decisions into a new round. Customised or branded reports, shared rule libraries, accounts, collaboration, batch runs, hosted services, timing logs, and pricing. In-app analysis of observation-level records, automatic imputation, and new target languages.

Avoid adding hooks or settings for these. If a task seems to need one, describe the need in the report and continue.

## 7. Report after each package

1. Package, branch, and commits.
2. What changed for the user, then the files involved.
3. Check results copied from the actual run, and anything that was not run.
4. Each acceptance test: passed, failed, or not written.
5. Items marked NEEDS_STATISTICAL_REVIEW, with options and your recommendation.
6. Questions for the owner and the next step.
