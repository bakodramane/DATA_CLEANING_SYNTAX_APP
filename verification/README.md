# SPSS v18 and Stata v14 verification kit

Version française : [README.fr.md](README.fr.md).

**Neither script has yet been run in IBM SPSS or in Stata.** The SPSS script has
been run in PSPP, which is not SPSS: that run is only an early warning. The
Stata do-file has not been run at all. This kit is how a person with the two
licences can check them.

## What is here

| File                  | Content                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| `verification.csv`    | 30 synthetic records. No real data.                                                                   |
| `expected-counts.csv` | For each flag, how many records must be 1, 0 and missing. Written by hand; R and Python reproduce it. |
| `run-spss.sps`        | Loads the data, runs the generated SPSS checks, compares.                                             |
| `run-stata.do`        | The same for Stata.                                                                                   |

The checks cover ranges with one and two limits, domains, skip and structural
checks with unknown routing, compound conditions, missing tests, numeric, text,
composite and blank identifiers, more than three missing codes (SPSS range form
and RECODE form), Tukey and MAD outliers with 19, 20 and 30 values and with no
spread, blank text, a condition the tool cannot read (a note, no flag), and
output names longer than 32 characters.

## Steps

1. Copy this folder to your computer.
2. SPSS: open `run-spss.sps`, replace `C:\path\to\verification` on the `CD`
   line with the folder's path, then choose Run > All.
3. Stata: open `run-stata.do`, replace `C:/path/to/verification` on the `cd`
   line, then run the whole file (`do run-stata.do`). It starts with
   `clear all`: save your work first.
4. Each flag prints `PASS` or `FAIL`, and the last line is `FINAL RESULT`.

Change nothing else. The result is a failure if there is no `FINAL RESULT: PASS`
line, if the script stops, or if the program reports an error, even one above a
PASS. A warning should be reported too.

## How to report

Send the program's whole output (SPSS: export the viewer as text; Stata:
`log using result.txt, text` before `do run-stata.do`, then `log close`), and
fill in:

| Program             | Exact version | Operating system | Date | Result (PASS / FAIL) | Errors or warnings |
| ------------------- | ------------- | ---------------- | ---- | -------------------- | ------------------ |
| IBM SPSS Statistics |               |                  |      |                      |                    |
| Stata               |               |                  |      |                      |                    |

## For maintainers

`verification.csv`, `expected-counts.csv` and the two scripts are generated.
`npm test` fails when they no longer match the renderers. Regenerate with
`UPDATE_VERIFICATION_KIT=1 npx vitest run tests/verification`.
