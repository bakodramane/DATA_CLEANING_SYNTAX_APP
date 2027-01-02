# Execution tests

`npm test` compares script text. `npm run test:exec` runs the generated R and Python scripts on
small synthetic files and checks the results. It is separate because it needs R and Python. SPSS and
Stata need licences and are not run.

## Install

Python 3.11 or later, with the versions in `tests/exec/requirements.txt`:

```sh
python3 -m pip install -r tests/exec/requirements.txt
```

R 4.3.3 with the package versions in `tests/exec/r-packages.json`. One way to install exact package
versions, from an R prompt:

```r
install.packages("remotes")
remotes::install_version("dplyr", "1.1.4")
remotes::install_version("haven", "2.5.4")
remotes::install_version("labelled", "2.12.0")
remotes::install_version("mice", "3.16.0")
```

The run stops with a message if `Rscript`, `python3`, or a package is absent or has another version.
Nothing is skipped. To use interpreters that are not on the path, set `RSCRIPT` or `PYTHON`.

## Run

```sh
npm run test:exec
```

## How a script is run

Each generated script expects a data frame named `data`. The harness writes the synthetic records to
a CSV file, loads it, and runs the generated file unchanged:

- R: `data <- read.csv(file, na.strings = c("", "NA"), check.names = FALSE)`, then `source(script)`.
- Python: `data = pd.read_csv(file)`, then the script is executed with `data` in scope.

## Writing a test

`tests/exec/harness.ts`:

- `buildPlan(dictionaryCsv, preset)` makes the same calls as the wizard.
- `runScenario({ plan, rows })` returns, for `r` and `python`, either an error message or every
  `flag_*` and `missing_*` column record by record (`null` for missing), with counts.
- `rProbe` adds R code that runs after the script, for results that are not flags.

## Expected failures

`tests/exec/expected-failures.ts` lists the demo scripts that do not run yet, each with its fault
number and the expected message. A listed script that runs, or fails differently, fails the run.
While a script is listed, the R and Python comparison for that case is reported as skipped.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests to it:

- `test`: format, lint, unit tests, build, then the browser tests and the offline test against the
  production build, in Chromium.
- `execution`: `npm run test:exec` in an `ubuntu:24.04` container, with R 4.3.3, its packages and
  PSPP 2.0.0 installed from pinned Ubuntu packages, and Python 3.13 with
  `tests/exec/requirements.txt`. A missing or different version fails the job.

PSPP is required there (`REQUIRE_PSPP=1`). Elsewhere its tests are marked as not run when it is
absent. PSPP is not SPSS, and neither SPSS nor Stata is run anywhere. A unit test keeps the
versions in the workflow equal to those the app reports as run.

## Results script

`tests/exec/results.exec.ts` runs the results script on synthetic records (the agricultural example,
each status, data shapes, French, the C and POSIX locales, schema validation). It also checks that
`data`, the seed, the options and the workspace are unchanged. `resultsFlags.exec.ts` compares the
flags it counts with those of the cleaning script, record by record, for every demo and preset, the
golden and hostile plans and a plan with analyst rules. `import.exec.ts` imports into the app a file
that R wrote. The driver inserts one test-only line that
keeps each check's flags.
