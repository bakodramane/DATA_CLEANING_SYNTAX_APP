# Missing values and flags

Date: 1 January 2027. Describes app v0.9.0 (commit `2b5fedd`). All data used was synthetic.

Three kinds of statement are kept apart:

- **Confirmed** by the owner on 1 January 2027: the rule in section 1, and the recommended option
  for each of U1 to U11 in section 5.
- **Today**: what the generated scripts do now.
- **Confirmed** later on 1 January 2027: under U5, outlier limits need at least 20 valid
  observations. With fewer than 20 the flag is missing, with a note. Not implemented yet.

Evidence marks: **executed** means run in R 4.3.3, Python (pandas 3.0.5) or GNU PSPP 2.0.0;
**inferred** means reasoned from the generated text and documented behaviour. No Stata or SPSS was
run. PSPP is not SPSS.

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

Update, work package 1 task 2: wizard plans now put every declaration before the
first step that reads a variable, plan validation warns when a plan does not, and
conditions are translated from a checked model (`docs/methodology.md`). The
tables below still describe v0.9.0. Missing values in conditions behave as
before: the three-valued rule is not yet applied. A range `a..b` is inclusive.

Update, task 3: there is one range check per variable (U11), and output names
follow `docs/methodology.md` rather than the forms shown below.

## 3. Every step type in the model

From `CLEANING_STEP_TYPES` in `src/core/cleaning-plan/cleaning-step.ts` (18 types).

| Step type                   | Makes a flag or indicator?     | Today, regarding missing values                                                      |
| --------------------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| `range_check`               | Yes                            | 3.1                                                                                  |
| `domain_check`              | Yes                            | 3.2                                                                                  |
| `structural_missing_check`  | Yes                            | 3.3                                                                                  |
| `skip_pattern_check`        | Yes                            | 3.3                                                                                  |
| `consistency_check`         | Yes, if a condition is given   | 3.4                                                                                  |
| `duplicate_id_check`        | Yes                            | 3.5                                                                                  |
| `outlier_flag`              | Yes (SPSS: template, always 0) | 3.6                                                                                  |
| `missingness_diagnosis`     | Indicator and summary          | 3.7                                                                                  |
| `missing_value_declaration` | No                             | Section 2                                                                            |
| `variable_label`            | No                             | Not affected                                                                         |
| `value_label`               | No                             | Not affected; codes with labels stay labelled                                        |
| `imputation`                | No flag                        | Fills values made missing by declaration, whatever the reason (inferred)             |
| `audit_log`                 | No                             | Comments only                                                                        |
| `summary_report`            | No                             | Prints summaries; SPSS `/MISSING=INCLUDE` counts declared codes as values (inferred) |
| `import_declaration`        | No                             | Unsupported: warning comment                                                         |
| `recode`                    | No                             | Unsupported: warning comment                                                         |
| `derived_variable`          | No                             | Unsupported: warning comment                                                         |
| `outlier_treatment`         | No                             | Unsupported: warning comment                                                         |

No other category or allowed-value check exists. `domain_check` covers allowed values;
the `string_length_check` rule makes a `range_check` that does not test text length, and
`string_blank_check` is a `missingness_diagnosis` that does not test for blank text.

In the tables below, "code" means a declared code in the checked variable after the declaration step.
"Structural skip" means the value is blank because routing says so. **No script can tell a
structural skip from any other blank** unless the check itself tests the routing condition. "Missing"
means a missing flag. Stata columns are inferred. The PSPP column is executed; SPSS is inferred from
it.

### 3.1 Range check (including one-sided limits)

| Case            | R   | Python | PSPP | Stata | Under the rule   |
| --------------- | --- | ------ | ---- | ----- | ---------------- |
| Code            | 0   | 0      | 0    | 0     | Missing          |
| System missing  | 0   | 0      | 0    | 0     | Missing          |
| Structural skip | 0   | 0      | 0    | 0     | Missing (see U7) |

A one-sided range (minimum 0 only) behaves the same way (executed).

### 3.2 Domain check

| Case            | R   | Python | PSPP | Stata | Under the rule   |
| --------------- | --- | ------ | ---- | ----- | ---------------- |
| Code            | 0   | 0      | 0    | 0     | Missing          |
| System missing  | 0   | 0      | 0    | 0     | Missing          |
| Structural skip | 0   | 0      | 0    | 0     | Missing (see U7) |

The allowed list includes the declared codes, so if the declaration step has not run, a code passes.

### 3.3 Structural-missing and skip-pattern checks

Both flag a value that is present when it should not be. In the test, both gave the same results.

| Case                                        | R   | Python | PSPP | Stata | Under the rule   |
| ------------------------------------------- | --- | ------ | ---- | ----- | ---------------- |
| Target blank, routed past (structural skip) | 0   | 0      | 0    | 0     | 0 (U2)           |
| Target blank or code, condition true/false  | 0   | 0      | 0    | 0     | 0 (U2, U8)       |
| Condition variable blank, target present    | NA  | 1      | 0    | 1     | Missing          |
| Condition variable code, target present     | NA  | 1      | 0    | 1     | Missing (see U6) |
| Condition variable and target both blank    | 0   | 0      | 0    | 0     | Missing (U2)     |

The Python result depends on the operator: `==` on `NaN` is false and `!=` is true. Only a
structural rule or a skip pattern held in the metadata creates these steps; CSV import supplies skip
patterns but no structural rules.

### 3.4 Consistency check

Condition `sales > 0 and production <= 0` (breach when true).

| Case                                    | R   | Python (brackets added) | PSPP | Stata | Under the rule |
| --------------------------------------- | --- | ----------------------- | ---- | ----- | -------------- |
| `sales` missing, `production` 0         | NA  | 0                       | 0    | 1     | Missing        |
| `sales` 100, `production` missing       | NA  | 0                       | 0    | 0     | Missing        |
| `sales` 0, `production` missing         | 0   | 0                       | 0    | 0     | Missing (U1)   |
| Both missing (includes structural skip) | NA  | 0                       | 0    | 0     | Missing        |

A declared code behaves as system missing once declared (inferred). As generated today, this Python
line does not run at all (baseline F2), and Stata uses `&&` (F5).

### 3.5 Duplicate identifier check

| Case                         | R                             | Python | PSPP                | Stata (`h` is first key part) | Under the rule                                   |
| ---------------------------- | ----------------------------- | ------ | ------------------- | ----------------------------- | ------------------------------------------------ |
| Blank number, repeated       | 0                             | 0      | 1                   | copies minus 1                | Missing, and reported as missing identifier      |
| Blank text, repeated         | 0 if read as NA; 1 by default | 0      | 1                   | copies minus 1                | Same                                             |
| Composite, second part blank | 0                             | 0      | 1                   | 1                             | Missing, and reported as missing identifier (U4) |
| Composite, all parts blank   | 0                             | 0      | 0 (single such row) | copies minus 1                | Same as blank                                    |

A declared code in an identifier becomes blank in R, Python and Stata, but stays a matching value in
SPSS (inferred). Structural skip does not normally apply to identifiers.

### 3.6 Outlier flags

| Case                      | R   | Python | PSPP/SPSS | Stata | Under the rule            |
| ------------------------- | --- | ------ | --------- | ----- | ------------------------- |
| Code                      | 0   | 0      | 0         | 0     | Missing                   |
| System missing            | 0   | 0      | 0         | 0     | Missing                   |
| Structural skip           | 0   | 0      | 0         | 0     | Missing (see U7)          |
| All values missing        | 0   | 0      | 0         | 0     | Missing                   |
| Constant column (MAD = 0) | 0   | 0      | 0         | 0     | Missing, with a note (U5) |

- SPSS syntax computes no limits: the flag is a template set to 0 (baseline F8), so the PSPP/SPSS
  column comes from the generated text.
- **Missing values are excluded from the limits** in R and Python (executed with values 1, 2, 3, 4,
  999 declared, blank: quartiles 1.75 and 3.25, median 2.5, MAD 1.4826) and in Stata (inferred).
  This holds only if the declaration step ran.
- Stata computes percentiles differently from R and Python, so Tukey limits may differ (inferred).

### 3.7 Missingness indicator

| Case                         | R   | Python | PSPP | Stata | Under the rule |
| ---------------------------- | --- | ------ | ---- | ----- | -------------- |
| Code, system missing or skip | 1   | 1      | 1    | 1     | 1 (U3)         |
| Value present                | 0   | 0      | 0    | 0     | 0 (U3)         |

R creates indicators only when `createIndicators` is set (off by default); the other three always do.
The executed R run had it switched on.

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

Note for WP1: today Python builds flags with `np.where(..., 1, 0)`, which cannot give a missing flag.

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
