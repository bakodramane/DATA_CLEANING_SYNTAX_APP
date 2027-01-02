# Changelog

All notable changes to this project will be documented in this file.

This project uses conventional commits and versioned release tags.

## Unreleased

### Duplicate checks need a record key

**Duplicate records are no longer checked on each identifier**, which flagged
every repeated `household_id` in a person-level file. Choose the record unit and
identifier key on the Variables step; until then there is no duplicate check, and
the outputs say so. Each identifier keeps its blank check. Earlier decisions to
turn the identifier rule off are kept and listed.

### Flag counts change

**Scripts from this version give different flag counts from v0.9.0 and earlier
on the same data.** A record that cannot be assessed now has a missing flag
instead of 0 or 1: it is counted neither as a breach nor as a pass. Count
breaches with `== 1` and use the non-missing flags as the denominator. The
cases are listed in `docs/semantics.md`.

### Fixed

- A confirmed deletion of stored data was lost if the page was reloaded or closed
  at once, and the deleted work was offered again. The request is now written down
  first and completed before anything is read or stored; progress and failures are
  shown. A choice to turn autosave off that cannot be saved is said.

### Added

- **Import results** on the Export step: the file of the results script is
  checked as untrusted input against the project and its plan, refused with a
  reason or shown as a table of unweighted counts. Results are kept in the project
  file (optional `results`, schema version 2) and autosave, and marked out of date
  when the checks change.
- An **R results script** on the preview and export steps: it runs each check on
  the data as imported, on a copy, and writes a file of counts to be treated as
  confidential (`docs/semantics.md`, schema `docs/schemas/results-v1.schema.json`).
  The app has not run it.
- The plan records a second fingerprint that leaves out the interface language
  (`metadata.checksFingerprint`, an added field).
- Variables of the record key are protected from imputation.
- Record unit and composite identifier key; flags `flag_record_key_duplicate`
  and `flag_record_key_missing`; optional `record` field in the plan.
- Your own comparison rules between variables, checked while typing; they only
  flag.
- Project file schema version 2, with migration from version 1.
- A project file format with published JSON Schemas, checked as untrusted input,
  and conversion of exported plans, v0.9.0 included, listing what cannot be
  recovered (`docs/project-file.md`).
- **Save project**, **Open project** and **New project** on every step, with the
  revision and unsaved changes shown, a question before unsaved work is
  replaced, notes on what an opened file could not restore, and a review history.
  Import warnings are kept with the project.
- Autosave in the browser (IndexedDB), with an offer to restore after a refresh,
  one copy per tab, at most 5 copies of closed tabs for 30 days, **Delete stored
  data**, and a switch to turn autosave off. Leaving the page asks only when
  neither a file nor autosave holds the work.
- The plan records the project revision and a content fingerprint
  (`metadata.projectRevision`, `metadata.contentFingerprint`, added fields),
  shown in script headers.
- A build identifier (version, short commit, commit date) at the foot of every
  step, in script headers, in the summary report and in the Cleaning Plan JSON
  (`metadata.appBuild`, an added field; v0.9.0 plans are still read).
- A Content Security Policy in production builds, and `npm run test:production`,
  which checks that the built app reaches no other origin, reopens with no
  server or network, and passes the browser tests.
- Continuous integration for format, lint, unit tests, build, browser and
  offline tests against the production build, and the R, Python and PSPP
  execution tests with pinned versions.
- The syntax preview, export step and summary count, per language, the checks
  with executable lines, those that need adaptation (a review note, or a variable SPSS or Stata cannot
  hold) and those
  the language cannot do, with reasons. Labels, imputation, audit log and other
  steps are listed apart. Script headers state the same counts and that the
  script has not been run.
- Each language is shown with what has been run, in which version and when.
- The summary report is titled "Cleaning plan · checks not run" and shows preset
  defaults, analyst decisions and the final selection separately.
- Rule review shows whether each rule follows the preset or your decision, with
  a control to return to the preset default, and lists decisions that are not
  in effect.
- A notice after an edit lists what it changed, a preset change is previewed
  before it is applied, and an import that would lose work asks first.
- `npm run test:exec` runs generated R and Python scripts on synthetic files
  (see `docs/testing-execution.md`).
- `verification/`: data, expected counts and one script each for checking the
  generated checks in SPSS v18 and Stata v14. Neither has been run there yet.

### Changed

- README, roadmap and guides state what has been run, what has not, and that
  what is kept in the browser.
- A new version of the app now waits: **Update now** or **Later**. No tab reloads
  by itself. A tab of 0.9.0 keeps 0.9.0 until every tab of the app is closed.

- SPSS and Stata are no longer marked "supported": their syntax is "generated",
  imputation is an "example" and the audit log is "comment only", in the rule
  library, the exported plan and the support matrix. Plans exported earlier are
  read unchanged.
- Imputation rule names and descriptions say that they give examples, and which
  languages do not run the named method.
- The plan preview shows "No errors" for the plan structure instead of "Ready".
- Flags are 1, 0 or missing in all four languages. Empty and space-only text is
  missing. Python flags are nullable `Int8`.
- Duplicate checks also write a missing-identifier flag; a blank key part gives
  a missing duplicate flag.
- Outliers need at least 20 valid values and a spread above zero; all languages
  use type 7 quartiles. SPSS computes the Tukey and MAD flags (run in PSPP only)
  instead of writing a template that set every flag to 0.
- Missingness indicators are made unless the plan switches them off, in all four
  languages. Wizard plans switch them off except at the strict level.
- A text-length rule, date limits, a consistency check without a condition and
  an unsupported outlier method give a review note and no flag.
- Script headers explain the three flag values.
- Skip, structural and consistency conditions are executed only when the whole
  text is a supported condition. Other text gives a review note in all four
  languages and a plan warning, and no flag variable.
- Plan validation rejects imputation of weights, strata and sampling units, and
  warns when a variable is read before its missing codes are declared.
- Output names are at most 32 characters, unique, the same in all four
  languages and listed in each script header. Some long names are shorter than
  before (`_skip`, `_struct`, `_consist`, `_dupid`), and later imputation blocks
  write `mice_fit_2`, `completed_data_example_2` and so on.
- One range check per variable: dictionary limits, with minimum 0 only when the
  dictionary gives no minimum.

### Fixed

- The plan ID comes from the project, not the survey name, and `createdAt` no
  longer changes each time the plan is rebuilt.
- Line breaks in labels are escaped in R and Python strings.
- Stata: text from a dictionary no longer expands as a macro or an expression,
  in commands or comments. Compared values are built with `char()` where needed;
  a label that cannot be written exactly is changed and warned about.
- A dictionary column named `constructor`, `prototype` or `__proto__` no longer
  stops a project from being saved, or its plan from being opened.
- Opening the app offline no longer raises an unhandled error from the update
  check.

- A file that yields no variables no longer replaces the current variables.
- Rule choices are no longer reset by a type or role correction, a manual
  variable change or a preset change. Rules are written in rule-library order,
  also after a rule is unticked and ticked again.
- Stata: value labels are attached only to integers and `.a` to `.z` on numeric
  variables; other labels are listed in a comment with a warning. The do-file no
  longer stops on labels of a text variable. A text variable is compared with
  text in domain checks and left out of `mi`.
- Stata: long `inlist()` calls are split; declared codes in text variables no
  longer go to `mvdecode`; imputation is one `mi impute chained` block after all
  checks, with `knn()` for predictive mean matching.
- SPSS: long lines are wrapped, well under the 256-byte batch limit.
- Python: the summary counts blank text as missing.
- A method that is not implemented, such as hot deck, is named in a warning with
  what is run instead.
- Two range rules no longer write the same flag, which lost breaches in R and
  Python and stopped SPSS and Stata.
- SPSS scripts handle more than three missing codes, as a range where that
  captures no other value and otherwise by recoding.
- SPSS checks on text variables no longer use `MISSING()`.
- R scripts quote reserved variable names; Stata and SPSS scripts and the plan
  warn about names those packages cannot hold.
- A data column named like a temporary object no longer replaces it in R or
  Stata.
- Free text no longer reaches executable code, including through survey titles
  and labels with line breaks.
- Compound conditions are bracketed in Python, and Stata uses `&` and `|`.
- Python skip patterns refer to data columns.
- Missing codes are declared before any condition or imputation reads them.
- Imputation predictor names that are not plan variables are rejected and never
  written into scripts.
- SPSS missing tests on text variables no longer use `MISSING()`.
- The R imputation example runs when categorical variables carry value labels.
  Only the copy passed to `mice()` is converted.
- The R imputation example no longer imputes weight, stratum or PSU variables
  when a plan asks for it.

## v0.9.0 - 2026-06-04

### Added

- Guided methodology presets for Rule Review.
- Documentation/reporting only preset.
- Basic validation only preset.
- Validation + outlier review preset.
- Analysis-ready with imputation suggestions preset.
- English/French preset UI and summary report text.
- Unit, app state, i18n, and Playwright coverage for preset behavior.

### Changed

- Presets now control default selected rule families while users can still
  manually select or deselect rules.
- Hard protections remain enforced for identifiers, structural missingness, and
  design variables.
- Summary reports now include the selected preset, rationale, included and
  excluded rule families, and review warning.

### Notes

- No backend, telemetry, cloud storage, authentication, script execution, or
  AI-assisted interpretation was added.

## v0.8.1 - 2026-06-04

### Changed

- Improved the Syntax step empty state.
- Clarified the distinction between a missing Cleaning Plan and a validation
  failure.
- Expanded Playwright coverage for English/French workflow guidance.
- Expanded Playwright coverage for empty states.
- Expanded Playwright coverage for export descriptions and French export
  completion.
- Updated documentation for reviewer-friendly guidance, empty states, warning
  grouping, and export purposes.

### Notes

- No backend, telemetry, cloud storage, authentication, script execution,
  AI-assisted interpretation, or major workflow redesign was added.

## v0.8.0 - 2026-06-04

### Added

- Generated script comments now follow the selected UI language.
- English/French comment localisation for SPSS, Stata, R, and Python
  renderers.
- Syntax previews and downloads use the selected language.
- Added and updated tests for language-aware renderer comments.

### Notes

- Executable syntax remains unchanged.
- Variable names, package names, commands, and citation keys remain unchanged.
- User-entered labels and value labels are not machine-translated.
- French comments are UTF-8 compatible.
- No backend, telemetry, cloud storage, authentication, script execution,
  external translation API, or AI-assisted translation was added.

## v0.7.0 - 2026-06-03

### Added

- English/French reviewer-facing rule text.
- Translated rule labels, descriptions, rationales, and warnings.
- French blocked-rule explanations.
- French Cleaning Plan preview rationales.
- English/French summary report reviewer text.

### Notes

- Generated executable syntax remains unchanged.
- Generated syntax comments remain English for now.
- No backend, telemetry, cloud storage, authentication, script execution,
  external translation API, or AI-assisted translation was added.

## v0.6.0 - 2026-06-03

### Added

- English/French UI foundation.
- Lightweight local dictionary-based i18n.
- Language selector in the application header.
- English default language with a French option.
- Local persistence of the selected language.
- English fallback for missing translation keys.
- French translations for the core workflow UI.
- French importer and privacy warnings where feasible.
- French workflow end-to-end coverage.

### Notes

- Generated syntax comments remain English for now.
- No backend, telemetry, cloud storage, authentication, script execution,
  external translation API, or AI-assisted translation was added.

## v0.5.0 - 2026-06-03

### Added

- Realistic synthetic official-statistics demo dictionaries.
- Household/labour, agricultural holding, livestock/crop, and
  income/expenditure examples.
- Reviewer Cleaning Plans for methodology validation.
- Richer default demo dictionary.
- Documented SPSS, Stata, R, and Python syntax examples.
- Expanded methodology guidance.
- Official-statistics reviewer checklist.
- Regression tests confirming example dictionaries generate valid Cleaning Plans
  and render in all four languages.

### Notes

- No backend, telemetry, cloud storage, authentication, script execution, or
  AI-assisted interpretation was added.

## v0.4.2 - 2026-06-03

### Added

- Renderer capability metadata for SPSS v18, Stata v14, R, and Python.
- Full-file golden tests for household, agriculture, and structural-missing
  Cleaning Plans.
- Twelve golden files covering SPSS, Stata, R, and Python renderer outputs.
- Renderer support matrix documentation.
- Support-matrix consistency tests.

### Changed

- Improved SPSS, Stata, R, and Python renderer warnings.
- Added clearer partial-support comments in generated scripts.
- Improved structural-missingness and imputation-limit documentation in
  renderer output.

### Notes

- No backend, telemetry, cloud storage, authentication, script execution, or
  AI-assisted interpretation was added.

## v0.4.1 - 2026-06-02

### Added

- Importer support matrix documentation.
- Exact supported fields and known limitations by format.
- DDI edge-case fixture covering partial Codebook metadata.
- Regression tests for CSV, Excel, DDI, SAV, and DTA import paths.

### Changed

- Improved fallback warnings for `.sav` and `.dta` imports.
- Improved CSV and Excel importer warnings for malformed or partial inputs.
- Added DDI source metadata consistency for importer results.

### Notes

- No new backend, telemetry, cloud storage, authentication, script execution, or
  observation-level profiling was added.

## v0.4.0 - 2026-06-02

### Added

- Stata `.dta` metadata-import path.
- SPSS `.sav` metadata-import path.
- Conservative metadata-only parsing for supported package-file structures.
- Local browser-only processing for SPSS and Stata package-file imports.
- No observation-level data imported into app state.
- Visible confidentiality warnings for SPSS and Stata files.
- Fallback guidance for unsupported or malformed `.sav` and `.dta` files.
- New documentation for importing SPSS and Stata metadata.
- Unit tests and Playwright coverage for package-file import paths and safe
  fallback handling.
- Continued support for CSV, Excel, manual entry, and DDI XML workflows.
- Continued offline-first PWA behavior.

### Notes

- No backend, telemetry, cloud storage, authentication, or script execution was
  added.

## v0.3.0 - 2026-06-02

### Added

- DDI XML Codebook-style metadata import.
- Extraction of study title, variables, labels, text/question/universe notes,
  categories, value labels, valid ranges, variable groups, and source metadata.
- Explicit missing-code handling from DDI missing markers.
- Conservative inferred missing-code detection with warnings for review.
- Invalid XML and non-DDI warning/error handling.
- UI support for `.xml` upload.
- DDI-imported variables integrated into Variable Review, rule recommendations,
  Cleaning Plan generation, syntax previews, and exports.
- DDI importer unit tests and a Playwright DDI upload workflow test.
- Continued offline-first behavior.

### Notes

- No backend, telemetry, cloud storage, authentication, or script execution was
  added.

## v0.2.0 - 2026-06-02

### Added

- Full manual variable-entry UI for building a dictionary without uploading a
  file.
- Manual add, edit, and remove workflow for manually entered variables.
- Validation feedback for manual entries, including required names, duplicate
  names, required types, malformed label text, and invalid ranges.
- Manual-variable integration with rule recommendations, Cleaning Plan
  generation, syntax preview, and exports.
- Playwright browser-level workflow tests.
- Browser test coverage for the demo workflow, manual-entry workflow, validation
  workflow, CSV paste, and Excel upload.

### Notes

- No backend, telemetry, cloud storage, authentication, or script execution was
  added.

## v0.1.1 - 2026-06-02

### Changed

- Improved rule-library reference details and verification notes.
- Clarified methodology cautions for imputation and renderer limitations.
- Improved GitHub Pages deployment documentation and manual workflow readiness.
- Added post-release QA and roadmap notes.

### Notes

- No functional app changes.

## v0.1.0 - 2026-06-02

### Added

- Offline-first Progressive Web App support with manifest metadata, generated
  service worker, app-shell caching, and installability assets.
- Local metadata workflow for demo dictionaries, pasted CSV dictionaries,
  uploaded CSV dictionaries, and uploaded Excel `.xlsx` dictionaries.
- Variable review and correction for detected variable types and roles.
- Metadata-driven rule review with recommended and blocked rules.
- Language-neutral Cleaning Plan generation with assumptions, warnings,
  citations, and renderer capability information.
- Syntax preview and local export for SPSS v18, Stata v14, R, and Python.
- Cleaning Plan JSON and plain-language summary report downloads.
- Release documentation covering user workflow, architecture, methodology,
  references, offline mode, contribution, GitHub Pages setup, and release
  checks.

### Limitations

- Generated syntax must be reviewed before production use.
- The app generates syntax only; it does not execute scripts or clean datasets.
- DDI XML, SPSS `.sav`, and Stata `.dta` metadata import are not implemented.
- AI-assisted interpretation, online rule-pack fetching, backend services,
  authentication, telemetry, analytics, and cloud storage are not implemented.
- Some advanced and specialist rule types have partial or unsupported renderer
  coverage.
- Several bibliographic entries remain marked `NEEDS_VERIFICATION`.

## Draft Release Notes For v0.1.0

The first public release of the Survey Data Cleaning Syntax Generator provides
an offline-first, local-only workflow for generating reviewable data-cleaning
syntax from survey metadata.

Highlights:

- installable Progressive Web App that can reopen offline after the first load;
- CSV, Excel `.xlsx`, pasted CSV, and demo dictionary metadata inputs;
- transparent rule engine for variable labels, value labels, missing codes,
  range checks, domain checks, missingness diagnosis, outlier flags, identifier
  checks, and survey-design warnings;
- language-neutral Cleaning Plan JSON for audit and review;
- SPSS v18, Stata v14, R, and Python syntax previews;
- local downloads for scripts, Cleaning Plan JSON, and summary reports;
- no backend, telemetry, analytics, cloud storage, or user-data upload.

Known limitations:

- generated syntax is a reviewable draft, not an executed cleaning process;
- DDI XML, SPSS `.sav`, and Stata `.dta` metadata import are not included;
- AI-assisted interpretation and online rule-pack updates are not included;
- several references still need full bibliographic verification.
