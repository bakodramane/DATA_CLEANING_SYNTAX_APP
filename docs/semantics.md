# Missing values and flags

Date: 1 January 2027. Describes work package 1 (after app v0.9.0, commit `2b5fedd`); v0.9.0
results are kept as "before". All data used was synthetic.

Three kinds of statement are kept apart:

- **Confirmed** by the owner on 1 January 2027: the rule in section 1, and the recommended option
  for each of U1 to U11 in section 5.
- **Now**: what the generated scripts do. **Before**: what v0.9.0 did.
- **Confirmed** later on 1 January 2027: under U5, outlier limits need at least 20 valid
  observations. With fewer than 20 the flag is missing, with a note.

Evidence marks: **executed** means run in R 4.3.3, Python (pandas 3.0.5) or GNU PSPP 2.0.0;
**inferred** means reasoned from the generated text and documented behaviour. No Stata or SPSS was
run. PSPP is not SPSS. The "now" results for R, Python and PSPP are asserted record by record in
`tests/exec/flagRule.exec.ts`; PSPP tests are reported as not run where `pspp` is not installed.

## 1. Confirmed rule

Confirmed by the owner on 1 January 2027:

> A flag is 1 for a breach, 0 for a pass, and missing when the record cannot be assessed because a variable the check needs is missing.

Also confirmed: "Blank identifiers are reported as missing identifiers, separately from
duplicates."

## 2. Declared missing codes and system missing

"Declared code" is a value listed in the dictionary as missing (for example 999 = unknown). "System
missing" is a blank cell. The declare-missing step changes them like this:

| Language | Generated step                     | Declared code afterwards               | Differs from blank? | Evidence                     |
| -------- | ---------------------------------- | -------------------------------------- | ------------------- | ---------------------------- |
| R        | `if_else(x %in% c(...), NA, x)`    | `NA`; the code is overwritten          | No                  | executed                     |
| Python   | `data["x"].replace([...], np.nan)` | `NaN`; the code is overwritten         | No                  | executed                     |
| Stata    | `mvdecode x, mv(...)`              | `.` for every code; the reason is lost | No                  | inferred                     |
| SPSS     | `MISSING VALUES x (...)`           | value kept, marked user-missing        | Yes (`SYSMIS`)      | PSPP executed; SPSS inferred |

Test: `x` valid from 0 to 100, codes 999 (outside) and 50 (inside). After declaration, the range
flag was 0 for both in R, Python and PSPP. Range, outlier and comparison lines do not see declared
codes. In PSPP `MISSING(x)` was 1 for both, `SYSMIS(x)` was 0, and `x > 100` on 999 gave missing.

Declaration does **not** always come before the checks:

- Within one variable it does (rule order).
- Across variables it does not. Steps follow dictionary order. A condition on `tgt` that reads `src`,
  listed after `tgt`, runs before `src` is declared: with `src = 9` (declared), the skip flag was
  **1** in R, Python and PSPP (executed).
- The `documentation_only` preset has no declaration step, and the analyst can untick it. The codes
  are then ordinary values: 999 breaches a 0 to 100 range and 50 passes (inferred).

SPSS allows at most three separate missing values per variable. With four codes the generated
`MISSING VALUES` line failed in PSPP: "Too many numeric missing values".

Now: wizard plans put every declaration before the first step that reads a variable, and plan
validation warns when a plan does not. Every check then treats a declared code as missing. Without
the declaration step (the analyst unticks it, or the `documentation_only` preset), checks in all
four languages treat numeric codes as ordinary values; text codes are treated as missing by
Stata and SPSS checks only. Conditions are translated from a checked model
(`docs/methodology.md`); a range `a..b` is inclusive. SPSS declarations with more than three codes
use a `THRU` range or `RECODE`. Stata text variables are not passed to `mvdecode`, which rejects
them; the declaration blanks their declared codes instead.

## 3. Every step type in the model

From `CLEANING_STEP_TYPES` in `src/core/cleaning-plan/cleaning-step.ts` (18 types).

| Step type                   | Makes a flag or indicator?   | Regarding missing values                                                             |
| --------------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| `range_check`               | Yes, for numeric limits      | 3.1                                                                                  |
| `domain_check`              | Yes                          | 3.2                                                                                  |
| `structural_missing_check`  | Yes                          | 3.3                                                                                  |
| `skip_pattern_check`        | Yes                          | 3.3                                                                                  |
| `consistency_check`         | Yes, if a condition is given | 3.4                                                                                  |
| `duplicate_id_check`        | Yes, two flags               | 3.5                                                                                  |
| `outlier_flag`              | Yes                          | 3.6                                                                                  |
| `missingness_diagnosis`     | Indicator and summary        | 3.7                                                                                  |
| `missing_value_declaration` | No                           | Section 2                                                                            |
| `variable_label`            | No                           | Not affected                                                                         |
| `value_label`               | No                           | Not affected; codes with labels stay labelled                                        |
| `imputation`                | No flag                      | Fills values made missing by declaration, whatever the reason (inferred)             |
| `audit_log`                 | No                           | Comments only                                                                        |
| `summary_report`            | No                           | Prints summaries; SPSS `/MISSING=INCLUDE` counts declared codes as values (inferred) |
| `import_declaration`        | No                           | Unsupported: warning comment                                                         |
| `recode`                    | No                           | Unsupported: warning comment                                                         |
| `derived_variable`          | No                           | Unsupported: warning comment                                                         |
| `outlier_treatment`         | No                           | Unsupported: warning comment                                                         |

No other category or allowed-value check exists. `domain_check` covers allowed values.

A check that would test nothing makes no flag, and the step is counted as requiring adaptation:
the `string_length_check` rule (text length is not tested), range limits on text or limits that
are not numbers (such as dates), a consistency check without a condition, and an unsupported
outlier method. The `string_blank_check` rule is a `missingness_diagnosis`; blank text now counts
as missing (U10). Date limits are not tested (accepted with WP1); the alternative is a date
comparison that parses the column in each language.

**Missing** means, in checks, indicators and identifiers: system missing, a declared code once
declared, and empty or space-only text (U10). R and Python test the column type when the script
runs. Stata does the same when the dictionary does not give the type. The SPSS syntax then treats
the column as numeric and warns. Source columns are never changed for this.

Flags are `NA` (integer) in R, `<NA>` (nullable `Int8`) in Python, `.` (byte) in Stata and
`SYSMIS` in SPSS.

In the tables below, "code" means a declared code in the checked variable after the declaration
step. "Structural skip" means the value is blank because routing says so. **No script can tell a
structural skip from any other blank** unless the check itself tests the routing condition (U7).
"Missing" means a missing flag. "Now" holds for R, Python and PSPP (executed) and Stata
(inferred); SPSS is inferred from PSPP. "Before" lists R / Python / PSPP / Stata in v0.9.0.

### 3.1 Range check (including one-sided limits)

| Case            | Now     | Before        |
| --------------- | ------- | ------------- |
| Code            | Missing | 0 / 0 / 0 / 0 |
| System missing  | Missing | 0 / 0 / 0 / 0 |
| Structural skip | Missing | 0 / 0 / 0 / 0 |

A one-sided range behaves the same way.

### 3.2 Domain check

| Case            | Now     | Before        |
| --------------- | ------- | ------------- |
| Code            | Missing | 0 / 0 / 0 / 0 |
| System missing  | Missing | 0 / 0 / 0 / 0 |
| Structural skip | Missing | 0 / 0 / 0 / 0 |

The allowed list includes the declared codes, so if the declaration step has not run, a code passes.

### 3.3 Structural-missing and skip-pattern checks

Both flag a value that is present when it should not be. A skip flag is 1 when the target is
present and the applicability condition is certainly false; a structural flag when the target is
present and the condition is certainly true.

| Case                                        | Now     | Before         |
| ------------------------------------------- | ------- | -------------- |
| Target blank, routed past (structural skip) | 0 (U2)  | 0 / 0 / 0 / 0  |
| Target blank or code, condition true/false  | 0 (U8)  | 0 / 0 / 0 / 0  |
| Condition variable blank, target present    | Missing | NA / 1 / 0 / 1 |
| Condition variable code, target present     | Missing | NA / 1 / 0 / 1 |
| Condition variable and target both blank    | Missing | 0 / 0 / 0 / 0  |

Neither check reports a value that is blank although required (U2); the script header says so. Only
a structural rule or a skip pattern held in the metadata creates these steps; CSV import supplies
skip patterns but no structural rules.

### 3.4 Consistency check

An analyst's comparison rule is one such step (`step_rule_r<n>`). The app accepts only a condition
that its parser and checker can run, and the rule only flags. A renamed variable is renamed in the
condition from its parsed form. A rule whose variable was removed, or changed to a type it cannot
compare, is kept, listed as not applicable with the reason, and gets no executable line.

Condition `sales > 0 and production <= 0` (breach when true).

| Case                                    | Now     | Before         |
| --------------------------------------- | ------- | -------------- |
| `sales` missing, `production` 0         | Missing | NA / 0 / 0 / 1 |
| `sales` 100, `production` missing       | Missing | NA / 0 / 0 / 0 |
| `sales` 0, `production` missing         | Missing | 0 / 0 / 0 / 0  |
| Both missing (includes structural skip) | Missing | NA / 0 / 0 / 0 |

For compound conditions (U1), the flag is 1 when the known parts already make the breach certain
(`a > 0 or b > 0` with `a = 1` and `b` missing), otherwise missing when a needed variable is
missing. A variable that is only tested with `missing` or `not missing` is never needed. Before,
the Python line did not run (F2) and Stata used `&&` (F5).

### 3.5 Duplicate and missing identifiers

Duplicate records are checked once, on the **record key** the analyst chooses (one variable or
several, any role), never on each identifier by itself: in a person-level file a repeated
`household_id` is expected. The check (`step_record_key_duplicates`) makes
`flag_record_key_duplicate` and `flag_record_key_missing` (always 1 or 0, 1 when any key part is
missing). Each identifier also keeps its own missing-identifier flag, with or without a key.

No duplicate check is made, and the Variables step, script headers, coverage and summary say why,
when: no key is chosen; a variable of the key was removed (or a dictionary imported again) and the
analyst has not confirmed the key; the analyst turned the check off; or the preset omits duplicate
checks and the analyst did not turn it on. A shortened key is never used, since it gives false
duplicates. A plan exported earlier with per-identifier duplicate steps renders as before.

Variables of the record key are protected from imputation like identifiers, by every route, also
while the key is incomplete; a plan that imputes one does not validate. The protection ends when the
variable leaves the key. NEEDS_STATISTICAL_REVIEW: key variables are excluded from imputation as
targets; whether they may be predictors is unchanged (by role, as for identifiers).

A declared code in a key counts as missing only when its declaration step is in the plan
(section 2). The key check flags:

| Case                                     | Duplicate, now | Missing identifier, now | Before (R / Python / PSPP / Stata)   |
| ---------------------------------------- | -------------- | ----------------------- | ------------------------------------ |
| Blank number or text, repeated           | Missing        | 1                       | 0 / 0 / 1 / copies minus 1           |
| Composite, one part blank                | Missing        | 1                       | 0 / 0 / 1 / 1                        |
| Composite, all parts blank               | Missing        | 1                       | 0 / 0 / 0 or 1 / copies minus 1      |
| Declared code in a key (after declaring) | Missing        | 1                       | As blank; SPSS matched it (inferred) |

Records with a blank key part never make a complete record a duplicate. The SPSS syntax restores
the record order after sorting.

### 3.6 Outlier flags

Limits are calculated from the valid values of the whole file. The flag is missing for every
record of a variable with fewer than 20 valid values or a spread of zero (MAD, or IQR for Tukey),
and the script prints a note. With exactly 20 the variable is assessed.

| Case                                 | Now     | Before        |
| ------------------------------------ | ------- | ------------- |
| Code                                 | Missing | 0 / 0 / 0 / 0 |
| System missing or structural skip    | Missing | 0 / 0 / 0 / 0 |
| All values missing                   | Missing | 0 / 0 / 0 / 0 |
| Fewer than 20 valid values           | Missing | Assessed      |
| Constant column (MAD = 0 or IQR = 0) | Missing | 0 / 0 / 0 / 0 |

- All four languages use the same definitions: type 7 quartiles (linear interpolation at
  `(n-1)p + 1`), median, and MAD times 1.4826. Stata and SPSS compute them from the sorted data,
  because their own percentile commands do not interpolate this way, then restore the order.
- The SPSS syntax gave the same flags as R in PSPP. It has not been run in SPSS, and the script
  says so. Before, it was a template that set every flag to 0 (F8).

### 3.7 Missingness indicator

| Case                                     | Now    | Before |
| ---------------------------------------- | ------ | ------ |
| Code, system missing, blank text or skip | 1 (U3) | 1      |
| Value present                            | 0      | 0      |

Indicators are made in all four languages unless the plan sets `createIndicators` to false. The
wizard sets it to false except at the `strict` level, so most wizard plans now make none. Before,
R made them only on request and the other three always did.

## 4. What later commands do with a missing flag

Test flags: `1, 0, missing, 0, 1` (rows 1 to 5).

| Operation         | R (numeric)                   | Python float `NaN`           | Python `Int8` / `pd.NA`    | PSPP               | Stata (inferred)          |
| ----------------- | ----------------------------- | ---------------------------- | -------------------------- | ------------------ | ------------------------- |
| Sum               | `NA` unless `na.rm`           | 2                            | 2                          | 2 (`DESCRIPTIVES`) | 2 (`summarize`)           |
| Count `== 1`      | 2 with `na.rm`                | 2                            | 2                          | rows 1, 5          | rows 1, 5                 |
| Filter `!= 0`     | rows 1, 5 (`filter`)          | **1, 3, 5**                  | 1, 5                       | rows 1, 5          | **1, 3, 5**               |
| Filter "not 1"    | `!(f == 1)`: 2, 4             | **2, 3, 4**                  | 2, 4                       | 2, 4               | `f != 1`: **2, 3, 4**     |
| Base indexing     | `d[d$f==1,]` adds an `NA` row | as filter                    | as filter                  | not applicable     | not applicable            |
| Mean              | `NA`; 0.5 with `na.rm`        | 0.5                          | 0.5                        | 0.5                | 0.5                       |
| Share `== 1`      | `mean(f %in% 1)`: **0.4**     | `(f==1).mean()`: **0.4**     | 0.5                        | not tested         | `mean` of `f==1`: **0.4** |
| `if flag`         | error                         | **true**                     | error                      | not met            | **true**                  |
| Negation          | `!f`: `NA`                    | `~f`: error                  | `~f`: **-2, -1** (bitwise) | `NOT`: missing     | `!f`: 0                   |
| `np.where(f,1,0)` | not applicable                | **missing becomes 1**        | **missing becomes 1**      | not applicable     | not applicable            |
| Tabulation        | hidden unless `useNA`         | hidden unless `dropna=False` | same                       | shown as Missing   | hidden unless `missing`   |

A Python boolean mask with `pd.NA` drops the missing row from both `d[m]` and `d[~m]`; `np.where`
on it raises an error. PSPP `SUM(f, 0)` turns a missing flag into 0.

Safe forms: always test for 1, and take the denominator from assessed records only.

| Language | Breaches                                                  | Assessed records       | Do not use                         |
| -------- | --------------------------------------------------------- | ---------------------- | ---------------------------------- |
| R        | `sum(f %in% 1)`                                           | `sum(!is.na(f))`       | `if (f)`, `d[d$f == 1, ]`          |
| Python   | `int(f.eq(1).sum())`; filter with `f.eq(1).fillna(False)` | `f.count()`            | `f != 0`, `~f`, `np.where(f, ...)` |
| Stata    | `count if f == 1`                                         | `count if !missing(f)` | `if f`, `if f != 0`, `if f > 0`    |
| SPSS     | `SELECT IF (f = 1)`                                       | valid N of `f`         | `SUM(f, 0)`                        |

Every generated script states in its header the three flag values, the count `== 1`, and the
denominator. No generated line counts or filters on a flag.

## 5. Decisions on unclear cases

The owner confirmed the recommended option for each of U1 to U11 on 1 January 2027. The other
options are kept for the record. The owner also set the minimum under U5 on 1 January 2027: outlier
limits need at least 20 valid (non-missing) observations; with fewer than 20 the flag is missing,
with a note.

| Id  | Check types and question                                                                                                    | Options                                                                                                                                                                  | Confirmed option and effect on counts                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| U1  | Consistency, skip, structural: a compound condition already settled by its known parts (false AND missing; true OR missing) | A: any missing input gives missing. B: settle when logic allows (0 or 1). C: allow a certain breach (1), but never a pass (0) from incomplete input                      | **C**. No certain breach is lost and no record passes on partial data; fewer passes, more not assessed. Stata and Python need explicit code for any option                                                               |
| U2  | Skip, structural: target blank (the expected result of a skip)                                                              | A: 0 when the condition is known, missing when it is not. B: always missing. C: 0 even when the condition is unknown                                                     | **A**. Correct skips count as passes; records with unknown routing leave the denominator. The check does not test "blank although required"; say so in the script header                                                 |
| U3  | Missingness indicator                                                                                                       | A: always 0 or 1, outside the flag rule and breach totals. B: apply the rule                                                                                             | **A**. It is a measurement, always assessable; breach counts are unchanged                                                                                                                                               |
| U4  | Duplicate: composite key partly blank                                                                                       | A: duplicate flag missing, plus a separate missing-identifier flag. B: treat blank as a value                                                                            | **A**. Partly blank records leave the duplicate count and are counted as missing identifiers; possible duplicates among them are not reported                                                                            |
| U5  | Outlier: limits cannot be calculated, or spread (MAD or IQR) is zero                                                        | A: flag missing for the variable, with a note. B: 0. C: fall back to another method                                                                                      | **A**. The variable shows as not assessed, not as "no outliers". Today zero IQR would flag every differing value (inferred). Fewer than 20 valid observations is treated the same way (set by the owner, 1 January 2027) |
| U6  | Declared codes (refused, don't know) in a condition variable                                                                | A: unknown, so flag missing. B: a known answer, so `== 1` is false                                                                                                       | **A**. More records are not assessed; no breach rests on a refusal                                                                                                                                                       |
| U7  | All checks: should a structural skip be distinguishable from other missingness                                              | A: one missing flag; count "not applicable" separately only where the plan has a validated condition. B: a separate reason variable for every flag. C: never distinguish | **A**. Denominators are the same either way; only the explanation of excluded records differs                                                                                                                            |
| U8  | Skip, structural: target holds a declared code (for example -77 "not applicable")                                           | A: treat as no substantive answer (0). B: treat as present (possible breach). C: missing                                                                                 | **A**, which is today's result when declaration runs first. A "don't know" recorded on a question that should have been skipped is not reported; B would report it                                                       |
| U9  | Conditions that test a declared code, such as `crop == 99` where 99 is declared missing                                     | A: do not generate; raise a review note. B: evaluate against the raw code before declaration                                                                             | **A**. The check is counted as "requires adaptation" instead of silently never matching                                                                                                                                  |
| U10 | Text checks and identifiers: are empty or space-only strings missing                                                        | A: yes, in all four languages. B: only true system missing                                                                                                               | **A**. Blanks count as missing identifiers rather than duplicates, whatever the import options                                                                                                                           |
| U11 | Range: two rules write the same flag with different limits (baseline N1)                                                    | A: one flag per variable using the dictionary limits; heuristic minimum only when none is given. B: one flag per rule                                                    | **A**. Each record is counted once against the documented range                                                                                                                                                          |

Two points need a fix rather than a decision, whatever is chosen above: the declaration step must run
before every check that reads the variable (section 2), and SPSS needs another form for more than
three codes.

## The R results script

A separate script (`<survey>-r-results-script.R`) runs the checks of the R cleaning script, with
the same lines, on a copy of `data` and writes `<survey>-results-<run ID>.json`. It is offered for
a valid plan whether or not R is a chosen language, because it is not a cleaning script. The app
has not run it. The file holds exact counts, including small ones: treat it as confidential. It
holds no value, record identifier, path, user name or machine name. Its schema is
[`schemas/results-v1.schema.json`](schemas/results-v1.schema.json).

**Input.** `data` as imported. The script stops, writing nothing, if `data` is absent, is not a data
frame, has two columns of one name, or already holds a flag or missingness column that the cleaning
script creates. It changes neither `data`, the workspace, the random seed, the options nor the
working directory. Only `dplyr` is required. Grouping of a grouped tibble is ignored.

**Entries.** One entry per check and variable, identified by `stepId`, `variables` and `measure`
(`flag`, `duplicate`, `missing_identifier`). A duplicate check has two entries; missing identifiers
are counted over all records. Missingness indicators, imputation and reports are not checks. Flags
of a variable that is protected or not planned have no entry.

| Status        | Meaning                      | Reason codes                                                                                             |
| ------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `completed`   | Counts are given             | none                                                                                                     |
| `skipped`     | The check cannot say         | `no_rows`, `too_few_values` (outliers, under 20), `no_spread`, `no_eligible_record`                      |
| `failed`      | It ran wrongly or not at all | `variable_not_in_data`, `declaration_failed`, `type_mismatch`, `error`, `warning`, `counts_inconsistent` |
| `unavailable` | The script has no line       | the reason codes of script coverage (for example `rename_first`, `unparsed`)                             |

- Missing codes are declared first. If a declaration fails, every check that reads the variable
  fails (`declaration_failed`); it never runs on undeclared codes.
- Any R warning while a check runs fails that check (`warning`), because a warning can mean values
  were turned into `NA`. NEEDS_STATISTICAL_REVIEW: the alternative is to keep the counts and mark
  them as raised with a warning, which the file format has no field for.
- A column compared as a number must be numeric or logical, and one compared as text must not be
  numeric, unless it is wholly blank (`type_mismatch`). R would otherwise compare a factor by its
  labels, or text by its letters, without a message. NEEDS_STATISTICAL_REVIEW: this is stricter
  than the cleaning script, which runs such a comparison.
- R messages are shown on screen only and never written to the file.

**Counts.** `eligible + notApplicable + missingInformation` equals the number of records, and
`flagged` is at most `eligible`; the script checks both and otherwise writes `failed`. A record is
eligible when the flag is 0 or 1. It is not applicable when the flag is missing, at least one
variable the flag depends on is blank after declaration, and **every** such blank variable is
certainly routed past by an executable routing condition (structural missing or skip pattern) in
the plan. All other missing flags are missing information. So a record with one variable routed past
and another blank for another reason is counted once, as missing information, and an unknown routing
answer is missing information. NEEDS_STATISTICAL_REVIEW: the alternative is not applicable as soon
as any needed variable is routed past. In the skip and structural checks themselves a correct skip
is a pass (U2), so the record is eligible.

**Dataset and versions.** `variableNamesHash` is `md5:` followed by the MD5 of the column names of
`data`, in their order, each in UTF-8 (a name marked Latin-1, or not valid UTF-8, is converted from
Latin-1), joined by one line feed with none at the end. `weighted` is `false`. The file is ASCII.
It is written under a temporary name and renamed; the run ID (UTC time and four characters) keeps
one run from overwriting another.

**Import.** The app takes counts only, after the checks listed in `docs/project-file.md`.

**Which plan.** `contentFingerprint` covers all the project holds that shapes the outputs.
`checksFingerprint` leaves out the interface language only, so that the same plan read in the other
language is still recognised. Survey name, notes, labels, reasons and the chosen script languages
may not alter a check either, but stay in both.
