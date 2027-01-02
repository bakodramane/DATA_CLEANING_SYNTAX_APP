# Proposal: local results and a basic report (WP5)

Date: 2 January 2027. Status: **agreed by the owner on 2 January 2027**, with option A for each
decision in section 7: D1-A, D2-A, D3-A, D4-A, D5-A. The work is in progress.

## 1. How it would work

1. On the Project step, the analyst says what one row of the dataset is, and which variables
   identify it.
2. The app writes a **results script** in R, next to the cleaning scripts.
3. The analyst runs it on their own computer. It writes one small file of counts.
4. The analyst imports that file into the app, which checks it against the open project.
5. The analyst records what the review of the flagged records found.
6. The app writes the report, in English or French, as Markdown and as one HTML page.

The app never receives a record, a value, or an identifier. It receives counts and a hash of the
variable names.

## 2. Record unit and identifier key (resolves F12)

- **Unit:** household, person, plot, or other with a name typed by the analyst.
- **Key:** one or more variables, for example `household_id` + `person_id`.
- The duplicate check uses this key only. `household_id` is no longer checked for duplicates in a
  person-level file, where repeats are expected.
- Every other identifier keeps its check for blank values.
- The unit names the denominator in the report: "80 eligible plots".
- Both are saved in the project file. Files saved with WP4 still open, and the app then asks for the
  unit and key.

## 3. Results script

- It runs on the dataset as imported, in an object named `data`. It works on a copy and never changes
  `data`. It stops if `data` already holds columns made by the cleaning script.
- It uses the same generated lines as the R cleaning script, so the flags are the same.
- Each check runs on its own. An error in one is recorded as failed, and the others continue.
- It installs nothing and makes no network call.

### Counts

For each check, every record is counted once:

    records = eligible + not applicable + missing information
    excluded = not applicable + missing information

| Count               | Meaning                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| Eligible            | The flag is 0 or 1                                                                                |
| Flagged             | The flag is 1                                                                                     |
| Not applicable      | The flag is missing, and a variable the check needs is blank because the record is routed past it |
| Missing information | The flag is missing for any other reason                                                          |

This follows the rule confirmed on 1 January 2027, including U7: "not applicable" is separated only
where the plan has a routing condition that can be executed. Otherwise the record counts as missing
information. Counts are unweighted, and labelled so in the file and in the report.

### Status of each check

| Status        | Meaning                                                                  | Shown in the report as          |
| ------------- | ------------------------------------------------------------------------ | ------------------------------- |
| `completed`   | Ran, with at least one eligible record. Zero flags is a result           | "0 of 80 flagged"               |
| `skipped`     | Could not assess any record: too few values, no spread, or none eligible | "Not assessed", with the reason |
| `failed`      | Stopped with an error, or a variable is not in the dataset               | "Failed", with the reason       |
| `unavailable` | The script has no executable lines for it                                | "Not run", with the reason      |

Only `completed` checks have a flagged count and a percentage. Error messages from R can contain data
values, so the file holds a reason code and the message appears on the analyst's screen only.

## 4. Results file

JSON, named `<survey>-results.json`. Example for the brief's agricultural case:

```json
{
  "format": "data-cleaning-syntax-results",
  "schemaVersion": 1,
  "projectId": "2f0c6a1e-…",
  "planRevision": 12,
  "contentFingerprint": "9a41c07be2d35f18",
  "runId": "20270102T101500Z-7f3a",
  "runAt": "2027-01-02T10:15:00Z",
  "versions": {
    "app": "0.9.0 (1dfd2ff, 2027-01-02)",
    "r": "4.3.3",
    "dplyr": "1.1.4"
  },
  "dataset": { "rows": 100, "columns": 14, "variableNamesHash": "md5:…" },
  "weighted": false,
  "checks": [
    {
      "stepId": "step_harvested_above_planted",
      "variables": ["harvested_area_ha", "planted_area_ha"],
      "status": "completed",
      "eligible": 80,
      "flagged": 4,
      "notApplicable": 15,
      "missingInformation": 5
    }
  ]
}
```

- A JSON Schema is published beside the project file's.
- The hash shows whether two runs used the same variable names. It does not prove that the data are
  the same, and the report says so.
- The file holds exact counts, including small ones. The script and the app both say to treat it as
  confidential.

### What the importer refuses

- another project, or another revision of this project
- a check listed twice, missing from the file, or not in the plan
- counts that are negative, not whole, or do not add up to the number of rows; flagged above
  eligible; counts on a check that did not complete
- a newer format, an oversized file, or damaged content

A refusal gives the reason and leaves everything as it was.

**One exception:** if only the interface language changed, the revision number differs but the checks do not.
Such results are accepted, so that one run can give both the English and the French report.

If the plan changes after an import, the results are kept and marked out of date. No report is made
from them until the script is run again.

## 5. Recording the review

For each check with flagged records, the analyst can enter counts:

| Count                | Meaning                                         |
| -------------------- | ----------------------------------------------- |
| Verified corrections | Checked against a source, and the value changed |
| Confirmed as valid   | Checked, and the value kept                     |
| Unresolved           | The rest, worked out by the app                 |

With nothing entered, the report says "corrections unverified". A flag never counts as a correction,
and the entries cannot exceed the flagged count. No names or record identifiers are asked for.

## 6. Report outline

1. **Title and status:** survey, country, year, record unit, and key; project revision, run ID and
   date; "Unweighted counts".
2. **Summary:** how many checks completed, were not assessed, failed, or were not run.
3. **Results by check:** rule, variables, eligible, flagged, percentage of eligible, excluded (split
   by reason), and review outcome.
4. **Checks without a result:** each one, with its reason.
5. **Review outcomes:** verified corrections, confirmed as valid, and unresolved.
6. **Methods and limits:** the flag rule, the denominator, the missing codes, the preset, the
   analyst's decisions, the minimum cell size, and the software versions.
7. **References:** the citations of the rules used.

The sentence for the brief's example:

> Harvested area above planted area: 4 of 80 eligible records flagged (5%), 20 excluded (15 not
> applicable, 5 with missing information), corrections unverified.

> Superficie récoltée supérieure à la superficie plantée : 4 enregistrements signalés sur 80
> évaluables (5 %), 20 exclus (15 non concernés, 5 avec information manquante), corrections non
> vérifiées.

The HTML page is self-contained: no script, no external file, and no branding.

### Minimum cell size

- The analyst must choose a minimum, or choose "none", before the first report. The app suggests no
  figure, because the threshold belongs to the institution's disclosure policy.
- With a minimum of 5, a count from 1 to 4 is shown as "fewer than 5", without a percentage. Zero is
  shown.
- The report states the minimum used.

## 7. Decisions

Agreed by the owner on 2 January 2027: option A for D1 to D5. The other options are kept for the
record.

**D1. A record routed past a question that still has a value** (a non-grower with a harvested area)

- **A (recommended):** the value decides. The record is eligible, as the flag rule says now, and the
  skip check reports the routing problem.
- B: always exclude it as not applicable. This changes the flags in all four languages.

**D2. Duplicate check before a key is chosen**

- **A (recommended):** no duplicate check. The app and the scripts say that the key has not been
  chosen. This changes current output, where every identifier is checked.
- B: keep checking every identifier until a key is chosen. F12 then remains for anyone who skips the
  question.

**D3. Small counts that can be worked out from the others.** With 100 records and 97 eligible, a
hidden "excluded" count is plainly 3.

- **A (recommended):** also hide or blur whatever would reveal it. Here, "excluded: fewer than 5;
  eligible: more than 95", and the percentage is rounded to a whole number. The same applies when
  nearly all records are flagged.
- B: hide small counts only, and warn that others may reveal them.

**D4. Comparing two variables.** The brief's example needs "harvested area above planted area". The
scripts can already do this, but the app has no screen on which to enter such a rule.

- **A (recommended):** add a small form: a name, a condition for a breach, and a reason. The
  condition is checked as it is typed, and the rule is saved in the project.
- B: leave the form for later, and test the example with a prepared plan only. Analysts could not
  then use it themselves.

**D5. Where the counting code goes**

- **A (recommended):** a separate R results script. The cleaning script stays as it is, and one
  failed check does not stop the others.
- B: add it to the end of the R cleaning script. That is one file to run, but the first error stops
  everything and no results file is written.

## 8. Not included

Results from SPSS, Stata, or Python; weighted counts; results by region or other subgroup; comparison
between survey rounds; branded reports.

## 9. Order of work after agreement

1. Record unit, key, and duplicate checks; project file version 2; the consistency form if D4 is A.
2. The results script, run on synthetic data in R.
3. The importer and its refusals.
4. Review outcomes, minimum cell size, the report in both languages, and the closing checks.
