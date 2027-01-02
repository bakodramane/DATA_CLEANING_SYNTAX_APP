# Survey Data Cleaning Syntax Generator

An open-source, offline-first web app for turning survey metadata into
reviewable data-cleaning syntax.

The app is for official statisticians, survey operations teams, data managers,
and analysts who need a transparent first draft of cleaning and imputation
syntax from a data dictionary. It does not clean data and it does not run the
scripts it writes. It builds a language-neutral Cleaning Plan from imported
metadata, then renders syntax that an analyst reviews, adapts and runs in their
own statistical environment.

Version 0.9.0. The code in this repository also holds unreleased changes since
that tag; see the [Changelog](CHANGELOG.md).

## What It Does

- Imports a dictionary, and recommends rules for each variable. A methodology
  preset chooses which are selected by default; your own decisions stay through
  edits and preset changes.
- Writes flags for review. A flag is 1 for a breach, 0 for a pass and missing
  when the record cannot be assessed. Data is not deleted, capped or recoded
  without your decision, beyond declaring documented missing codes.
- Counts, for each language, the checks with executable lines, those requiring
  adaptation and those unavailable, with reasons. Text the app cannot read as a
  condition becomes a review note, never a command.
- Protects identifiers, structural missingness, weights, strata and primary
  sampling units.

The presets are:

- Documentation/reporting only: labels, metadata traceability, audit notes, and
  summary reporting.
- Basic validation only: labels, missing-value declarations, range/domain
  checks, structural-missingness protection, skip-pattern checks,
  blank-identifier checks, the duplicate check on a chosen record key, and
  design-variable warnings.
- Validation + outlier review: basic validation plus outlier flags for eligible
  numeric variables.
- Analysis-ready with imputation suggestions: adds missingness diagnosis and
  imputation examples where metadata and protections allow them.

## What Has Been Run

The app itself never runs a script. In development, on synthetic data:

| Target    | Run in                                                          | Last recorded  |
| --------- | --------------------------------------------------------------- | -------------- |
| R         | R 4.3.3, dplyr 1.1.4, haven 2.5.4, labelled 2.12.0, mice 3.16.0 | 1 January 2027 |
| Python    | Python 3.13, numpy 2.5.3, pandas 3.0.5, scikit-learn 1.10.0     | 1 January 2027 |
| SPSS v18  | **IBM SPSS: not run.** GNU PSPP 2.0.0 only, which is not SPSS   | 1 January 2027 |
| Stata v14 | **Not run.**                                                    | never          |

`npm run test:exec` repeats the R, Python and PSPP runs
([Execution Tests](docs/testing-execution.md)). To check SPSS or Stata, run the
kit in [`verification/`](verification/README.md). These runs show that the
scripts behave as intended on the test files, not that a method suits your
survey.

## What It Generates

- SPSS v18 syntax
- Stata v14 do-files
- R scripts
- Python scripts
- Cleaning Plan JSON
- Plain-language summary reports

The export step labels each file for review:

- Cleaning Plan JSON: reusable project configuration
- SPSS syntax: script for SPSS v18
- Stata do-file: script for Stata v14
- R script: script for R
- Python script: script for Python
- Plain-language summary report: reviewer-friendly documentation

## Multilingual Support

The app supports English/French workflow text through a lightweight local
dictionary. The language selector in the header switches core workflow labels,
help text, importer/privacy warnings, rule labels, rule descriptions, rule
rationales, blocked-rule explanations, Cleaning Plan preview rationales, and
plain-language summary report headings immediately, and stores the selected
language in browser local storage. No translation API, backend service,
telemetry, or AI-assisted translation is used.

Generated SPSS, Stata, R, and Python comments and reviewer guidance follow the
selected language where local English/French renderer-comment text exists.
Executable syntax is not translated: variable names, commands, package names,
function names, citation keys, and user-entered labels or value labels remain
unchanged. Generated outputs are UTF-8 text files.

## Metadata Inputs

- CSV dictionary files
- Excel `.xlsx` dictionary files
- DDI XML Codebook metadata files
- Stata `.dta` metadata paths
- SPSS `.sav` metadata paths
- Pasted CSV dictionary text
- Built-in synthetic official-statistics demo dictionaries
- Manual variable entry

The current release focuses on metadata-driven checks, rule review, syntax
preview, and local export. DDI XML support is an MVP Codebook importer for
common survey metadata structures; it is not full DDI lifecycle support. SPSS
and Stata package-file support is metadata-only and conservative: the app tries
to read dictionary/header metadata locally in the browser, does not import
observation-level records into app state, and warns users to prefer exported
CSV/Excel dictionaries when confidentiality rules prohibit opening full data
files.
Renderer coverage is documented in the
[Renderer Support Matrix](docs/renderer-support-matrix.md), including partial
support and known limitations by Cleaning Plan step type and target language.

## Screenshots

![Workflow start](docs/screenshots/workflow-start.png)

![Variable review](docs/screenshots/variable-review.png)

![Syntax preview](docs/screenshots/syntax-preview.png)

![Export step](docs/screenshots/export-step.png)

## Offline And Privacy

The app is a static Progressive Web App. After one online visit it opens again
with no network, and imports, rule review, previews and downloads all run in the
browser. Files are not uploaded. There is no backend, account, telemetry or
remote logging, and production builds carry a Content Security Policy that stops
the page connecting to any other origin. See [Offline Mode](docs/offline-mode.md),
including what such a policy cannot do.

**Your work is kept in this browser, on this device,** so that a refresh can
restore it; anyone using the same account can read it, and **Delete stored data**
removes it. This is not a backup: use **Save project** and download your files. A
saved project file, or an exported Cleaning Plan, can be opened again. A new
version of the app waits until you ask for it. See
[Autosave and recovery](docs/project-file.md#autosave-and-recovery).

Every step and every export shows a build identifier: version, short commit and
commit date, for example `0.9.0 (abc1234, 2027-01-02)`. Quote it when you report
a problem.

## Quick Start

Install dependencies:

```powershell
npm install
```

Run the development server:

```powershell
npm run dev
```

Run tests:

```powershell
npm test
```

Browser tests against the development server:

```powershell
npm run test:e2e
```

Browser, network and offline tests against the production build:

```powershell
npm run test:production
```

Run the generated scripts (needs R and Python, see
[Execution Tests](docs/testing-execution.md)):

```powershell
npm run test:exec
```

Build and preview the production app:

```powershell
npm run build
npm run preview
```

Recommended release checks:

```powershell
npm run format
npm run lint
npm test
npm run build
npm run test:e2e
npm run test:production
npm run test:exec
npm audit --omit=dev
git diff --check
```

## GitHub Pages

Public demo:

```text
https://bakodramane.github.io/DATA_CLEANING_SYNTAX_APP/
```

The demo shows the last manual deployment from `main`, which can be older than
this code. Compare the build identifier at the foot of the page; a page without
one predates it.

The Vite configuration uses a relative default base path (`./`), which is safe
for static hosting and GitHub Pages subpath deployments. If a deployment needs
an explicit repository base path, set `VITE_BASE_PATH` before building:

```powershell
$env:VITE_BASE_PATH='/DATA_CLEANING_SYNTAX_APP/'
npm run build
```

See [GitHub Pages Deployment](docs/github-pages.md) for setup notes and the
manual deployment workflow. See the
[v0.4.2 deployment validation note](docs/deployment-validation-v0.4.2.md) for
the latest public-demo validation result.

## Current Limitations

- Generated syntax must be reviewed before production use.
- The app generates syntax; it does not execute scripts or clean datasets.
- SPSS and Stata output has not been run in SPSS or Stata.
- The browser copy of your work is for recovery only and can be removed by the
  browser; keep project files.
- Imputation syntax is an example to adapt, and is never counted as a check.
- DDI XML import supports common DDI Codebook structures only. Users must
  review detected variable types, roles, value labels, missing codes, valid
  ranges, and source notes before using generated syntax.
- Stata `.dta` import supports conservative metadata extraction for tagged
  v117-v119-style files. Value-label tables and extended missing semantics may
  require an exported dictionary.
- SPSS `.sav` import supports classic SAV dictionary metadata, including simple
  value labels and user-missing values where present. Unsupported records return
  warnings and a CSV/Excel fallback message.
- Full DDI lifecycle support and every DDI version or edge case are not
  implemented.
- Observation-level data profiling is not implemented.
- Manual entry is variable-by-variable and does not yet import saved manual
  entry sessions.
- French support covers the main workflow, common warnings, rule review text,
  blocked-rule explanations, Cleaning Plan preview rationales, summary report
  headings, and generated SPSS/Stata/R/Python comments where local renderer
  comment translations exist. Executable syntax and user metadata are not
  machine-translated.
- AI-assisted interpretation, online rule-pack fetching, backend services,
  authentication, telemetry, analytics, cloud storage, external translation
  APIs, and AI-assisted translation are not implemented.
- Some renderer support is partial for advanced imputation and specialist rule
  types. See the [Renderer Support Matrix](docs/renderer-support-matrix.md).
- Browser install prompts and offline indicators vary by browser and platform.

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), then
see:

- [User Guide](docs/user-guide.md)
- [Importer Support Matrix](docs/importer-support-matrix.md)
- [Renderer Support Matrix](docs/renderer-support-matrix.md)
- [Importing SPSS And Stata Metadata](docs/importing-spss-stata.md)
- [Architecture](docs/architecture.md)
- [Methodology](docs/methodology.md)
- [Official Statistics Review Guide](docs/official-statistics-review.md)
- [Phase 16 Official-Statistics Examples](docs/phase-16-examples.md)
- [References](docs/references.md)
- [Offline Mode](docs/offline-mode.md)
- [Adding a Rule](docs/adding-a-rule.md)
- [Adding a Renderer](docs/adding-a-renderer.md)
- [Release Checklist](docs/release-checklist.md)
- [Post-Release QA](docs/post-release-qa-v0.1.0.md)
- [Roadmap](docs/roadmap.md)
