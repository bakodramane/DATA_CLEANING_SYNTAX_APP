# User Guide

This guide explains the local workflow for statisticians and survey staff using
the Survey Data Cleaning Syntax Generator.

The app generates syntax from metadata. It does not clean a dataset directly and
it does not run SPSS, Stata, R, or Python code.

The public demo, which shows the last manual deployment and can be older than
this guide, is at:

```text
https://bakodramane.github.io/DATA_CLEANING_SYNTAX_APP/
```

## Workflow

### 1. Start A New Project

Open the app and begin on the Project step. A project is the working context for
one survey dictionary and one generated Cleaning Plan.

The project name appears in generated scripts, download file names, and the
summary report. Use a name that a reviewer can recognise later.

### 2. Choose The UI Language

Use the language selector in the header to switch between English and French.
The visible workflow text updates immediately, and the selected language is
stored locally in the browser so it persists after reload. Switching language
does not clear the project, imported variables, selected rules, or generated
preview state.

French covers the core workflow, importer privacy warnings, rule labels,
descriptions, rationales, blocked-rule explanations, Cleaning Plan preview
rationales, and the plain-language summary report. Variable names, citation
keys, package names, software commands, function names, and generated SPSS,
Stata, R, and Python executable syntax remain unchanged. Generated script
comments and reviewer guidance follow the selected language where local
English/French renderer-comment text exists. User-entered labels, value labels,
and notes are not machine-translated. The app does not use AI-assisted
translation, external translation services, telemetry, or a backend.

### 3. Enter Project Information

Enter the survey name, country or organisation, survey year, notes, and target
syntax languages. The survey name is used in generated file names and report
headings.

### 4. Load The Demo Dictionary

Use **Load demo household survey dictionary** to try the workflow without
providing your own metadata. The built-in demo is a synthetic household/labour
survey dictionary with design variables, routing notes, declared missing codes,
and income variables. Additional synthetic official-statistics dictionaries are
maintained in the repository for agricultural holdings, livestock/crop modules,
and income/expenditure modules. The demo works offline after the first
successful app load.

### 5. Paste Or Upload A CSV Dictionary

Paste CSV dictionary text into the metadata box, or upload a local `.csv` file.
The app detects common dictionary columns such as variable name, label, type,
role, value labels, missing codes, and valid ranges. Unknown columns are kept as
source metadata for auditability.

### 6. Upload An Excel Dictionary

Upload a local `.xlsx` dictionary when the metadata is stored in a spreadsheet.
The app reads the workbook in the browser. The file is not uploaded to a server.

### 7. Upload A DDI XML Codebook

Upload a local `.xml` DDI Codebook file when the survey metadata is documented
in IHSN or World Bank-style XML. The app reads the XML in the browser and does
not upload it to a server.

The MVP importer extracts common Codebook metadata: study title, variable names,
labels, question or description text, universe notes, value labels, marked or
conservatively inferred missing codes, valid ranges, variable groups, and DDI
source notes. It warns when the XML is invalid, when the file does not look like
a DDI Codebook, or when a category or variable has partial metadata.

Review imported DDI variables carefully. Detected types, roles, missing codes,
and valid ranges are metadata-derived suggestions and may need correction in
Variable review. Missing categories marked in DDI, such as
`<catgry missing="Y">`, are imported as declared missing codes. Labels such as
`Don't know`, `Refused`, `Not stated`, `Not applicable`, `Missing`, and
`No response` may be inferred as missing codes with a warning so they can be
reviewed.

This is not full DDI lifecycle support. It focuses on practical DDI Codebook
metadata import and does not support every DDI version or edge case.

### 8. Upload Stata Or SPSS Package Files

Upload a local `.dta` or `.sav` file only when your confidentiality rules allow
the file to be opened in the browser. SPSS and Stata files may contain full
confidential microdata. The app processes files locally, attempts to extract
metadata only, does not upload files, and does not add observation-level values
to app state.

Prefer exported metadata dictionaries when confidentiality rules prohibit
opening full data files. The safe fallback workflow is to export a variable
dictionary from Stata or SPSS, save it as CSV or Excel, and import that
dictionary instead. See [Importer Support Matrix](importer-support-matrix.md)
and [Importing SPSS And Stata Metadata](importing-spss-stata.md) for support
details and fallback guidance.

Current Stata `.dta` support is conservative. The MVP parser reads tagged
v117-v119-style metadata sections for variable names, variable labels, storage
types, display formats, variable order, file label, case count, and value-label
set names. Binary value-label tables and extended missing-value semantics may
not be fully decoded, so the app warns users to review value labels and missing
codes manually or import an exported dictionary.

Current SPSS `.sav` support reads classic SAV dictionary records before the
data terminator. It extracts variable names, labels, storage types, display
formats, simple value labels, simple declared user-missing values, file label,
case count, and variable order where available. Range-based or specialised SAV
metadata may produce warnings and require an exported dictionary.

If direct metadata extraction is not possible, the app shows this fallback
message:

```text
Direct metadata extraction from this file was not possible. Export a metadata-only variable dictionary from SPSS or Stata to CSV/Excel, including variable names, labels, storage types, value labels, missing codes, valid ranges, and notes where available, then import that dictionary instead.
```

### 9. Add Variables Manually

Use manual variable entry when no dictionary file is available. Add each
variable with a name, label, type, role, and optional details such as storage
type, value labels, missing-value codes, valid range, allowed values,
skip-pattern note, and user notes.

Value labels can be typed in common formats:

```text
1=Male; 2=Female
1: Male, 2: Female
1 Male | 2 Female
```

Missing codes can be typed as labels or simple lists:

```text
-8=Don't know; -9=Refused
-8, -9
```

The app validates manual entries before adding them. It reports missing names,
invalid names, duplicate names, missing types, malformed label text, and ranges
where the minimum is greater than the maximum. Manual variables can be edited or
removed from the Metadata step, and their type or role can still be corrected in
Variable review.

### 10. Review Imported Or Manual Variables

Review each imported variable, including name, label, detected type, detected
role, value labels, missing codes, valid ranges, and detection notes.

If no variables are visible, return to Metadata input and import a dictionary,
load the demo, or add variables manually. The app shows this as an empty state
instead of silently advancing.

### Record Unit And Identifier Key

On the Variables step, say what one record is (a household, a person, a plot or another unit you
name) and add the variables that identify it, for example `household_id` and then `person_id`.
Duplicate records are checked on this key only. Without a key there is no duplicate check, and the
app and every script say so. If a key variable is removed, or a dictionary is imported again, choose
the key again or confirm the one shown. Variables of the key are never imputed, and a decision to
impute one is listed as not in effect until it leaves the key.

### 11. Correct Variable Types And Roles

Adjust the detected type or role when needed. Corrections immediately update
recommended rules and the generated Cleaning Plan.

### 12. Review Recommended Rules

Recommended rules are metadata-driven checks or documentation steps. They may
include variable labels, value labels, range checks, domain checks, missingness
diagnosis, blank-identifier checks, or outlier flags.
Rules are recommendations for review. Selecting a rule adds the proposed check
or documentation step to the Cleaning Plan; the app still does not clean data or
run syntax automatically.
When French is selected, visible rule labels, descriptions, rationales, and
rule warnings are translated locally. If a translation key is missing, the app
falls back to the English rule text instead of blocking the workflow.

At the top of Rule Review, choose a methodology preset. A preset changes which
rules are selected by default; it does not remove the need to review each rule.
You can still select or deselect individual rules after choosing a preset.

- **Documentation/reporting only**: use for audit handover or documentation
  when cleaning checks are not yet in scope. It focuses on labels, metadata
  traceability, audit notes, and the summary report.
- **Basic validation only**: use for first-pass metadata validation. It selects
  missing-value declarations, range and domain checks, structural-missingness
  protection, skip-pattern checks, identifier checks (section above), and
  design-variable warnings. It leaves outlier and imputation rules unselected.
- **Validation + outlier review**: use when reviewers need flags for unusual
  numeric values. It adds outlier flagging but still does not delete, cap,
  winsorise, or impute values.
- **Analysis-ready with imputation suggestions**: use when preparing an
  analysis dataset and reviewers are ready to assess imputation assumptions. It
  adds missingness diagnosis and conservative imputation suggestions where the
  metadata and protections allow them.

Presets never override hard protections: identifiers, structural missing
values, and survey design variables remain protected; generated syntax must
still be reviewed before production use.

#### Your decisions on rules

A rule you tick or untick stays that way when you edit, add, rename or remove
variables, or change the preset. Rules you have not touched follow the preset.
Under each rule, the screen says whether its state is the preset default or your
decision. **Return to preset default** removes your decision.

- **Changing the preset** first shows a preview: rules added, rules removed,
  your decisions kept and your decisions that do not apply. Nothing changes
  until you choose to apply and keep your decisions, apply and discard them, or
  cancel.
- **After an edit** on the Metadata or Variables step, a one-line notice counts
  what changed. **Show details** lists the rules no longer selected and why,
  decisions that no longer have an effect, and checks whose condition now needs
  adaptation, for example because it names a renamed variable. **Dismiss** it
  when you have read it.
- **Decisions that are not in effect** are listed at the top of the rules. A
  decision blocked by a change takes effect again if you reverse the change. The
  decisions of a removed variable are listed too; they do not come back, even if
  you add a variable with the same name.
- **Importing another dictionary**, or loading the demo, replaces the variables.
  If you would lose decisions, manual variables or corrections of type or role,
  the app states how many and asks first. A file that cannot be read, or gives
  no variables, replaces nothing.

Autosave keeps a copy in this browser; to keep your work or move it, [save the
project](#17-save-and-reopen-a-project).

### Your Comparison Rules

On the Rule Review step you can write a rule that compares variables: a name, the condition of a
breach and a reason. For example `harvested_area_ha > planted_area_ha`. The app says while you type
whether the condition can be run, and why not. Use variable names, `==`, `!=`, `<`, `<=`, `>`,
`>=`, `and`, `or`, `not` and `missing( )`; arithmetic is not understood. A rule only flags records.
It applies under every preset unless you deselect it. A new dictionary import discards the rules,
after asking.

### Run the Checks and Collect Counts (R)

The preview and export steps offer an **R results script**, whatever languages you chose. Load your
data as imported into a data frame named `data` (do not run the cleaning script first) and run the
whole file. It runs each check of the plan on a copy, leaves `data` as it was and writes
`<survey>-results-<run ID>.json` in the working directory, with counts per check: flagged, eligible,
not applicable and missing information, or why a check was not completed. Read the messages on
screen when a check failed. The app has not run the script and never sees your data. The file holds
exact counts, including small ones: treat it as confidential.

### Import the Results

On the Export step, **Import results** reads the file the results script wrote. Only counts are read.
A file that does not fit is refused with the reason and nothing changes: another project, other
checks (download the script again and rerun it), a check that is missing, repeated or unknown,
counts that do not add up, a newer format, or another kind of file. A file made while the interface
was in the other language is accepted and this is said. The table lists each check with its status
and counts; "nothing flagged", "not assessed", "failed" and "not run" are different results. Counts
are unweighted and exact: treat them as confidential.

The results are saved in the project file and in autosave. If you then change the checks, they are
kept and marked out of date; undoing the change makes them current again. Importing a second file
asks before replacing the first.

### 13. Understand Blocked Rules

Blocked rules are shown when a rule is not suitable for a variable. For example,
identifier variables are protected from imputation, and survey design variables
require specialist review before modification.
Blocked-rule explanations use the selected interface language where local
translations exist.
When no rules are blocked for a variable, the app says so and prompts users to
continue reviewing the selected recommendations.

### 14. Preview The Cleaning Plan

The Cleaning Plan is a language-neutral JSON representation of the selected
steps, variables, assumptions, warnings, citations, and renderer capability
information. It is the audit-friendly bridge between metadata and generated
syntax.

Plan structure errors and plan warnings are listed separately. "No errors" means
that scripts can be written from the plan. It says nothing about your data.

### 15. Preview Generated Syntax

Preview generated SPSS v18, Stata v14, R, and Python syntax. Syntax is heavily
commented so analysts can see which metadata and rule rationale produced each
step. When English or French is selected, generated comment headings, rationale
labels, citation labels, reviewer warnings, unsupported-step notes, and
partial-support guidance use that selected language. The executable syntax,
variable names, package names, function names, citation keys, and user-entered
codebook text stay unchanged.

**Reading the flags.** Each `flag_` variable is 1 for a breach, 0 for a pass,
and missing when the record cannot be assessed (for example a needed value is
blank or a declared missing code). Count breaches with `== 1` (`= 1` in SPSS)
and use only the non-missing records as the denominator. `missing_` indicators
and missing-identifier flags are always 1 or 0.

R and Python scripts have been run on synthetic data. SPSS syntax has only been
run in PSPP, which is not SPSS, and Stata do-files have not been run. Check them
before use; `verification/` in the repository holds a kit for that. In Stata,
imputation comes last in the do-file, because `mi` keeps imputed copies in the
data.

**What a script checks.** This app runs no check; it only writes syntax. For
each language, the Syntax and Export steps count the checks of the plan:

- **with executable lines**: the script creates a flag for the check;
- **requiring adaptation**: the check is not ready to run. The script has only a
  review note and you must write the check yourself, or its lines use a variable
  SPSS or Stata cannot hold and you must rename it first;
- **unavailable in this language**: the app cannot write this check at all.

A check is one flag for one variable, or one consistency or duplicate step.
Imputation, diagnosis, labels, the audit log and similar steps are listed apart
and never counted as checks. Open the lists under the counts to see the reasons.
The same line states what has been run: for example, SPSS syntax only in PSPP.

Some renderer features are intentionally partial. The syntax preview and
downloads include warning comments when a step is a review template or needs
analyst adaptation. See the [Renderer Support Matrix](renderer-support-matrix.md)
for exact support by step type and language.
If no script has been generated yet, the Syntax step tells users to generate a
valid Cleaning Plan and keep at least one target language selected.

### 16. Download Scripts And Reports

Download generated scripts and the plain-language summary report from the Export
step. Downloads are browser-generated files and are not cached as remote server
responses.
The export rows explain the purpose of each file:

- Cleaning Plan JSON: reusable project configuration for audit, review, or later
  comparison.
- SPSS syntax: script for SPSS v18.
- Stata do-file: script for Stata v14.
- R script: script for R.
- Python script: script for Python.
- Plain-language summary report: documentation for reviewer sign-off and
  handover.

The summary report is titled "Cleaning plan · checks not run". It gives a table
of the check counts for each selected language, with reasons, then three lists:
what the preset selects by default, your decisions (including those not in
effect and those of removed variables), and the final selection.

The summary report follows the selected interface language for reviewer-facing
headings, selected rule names, step type labels, rationales, and translated rule
warnings. Generated scripts keep technical syntax stable across language
selection while generated comments use the selected language where local
renderer-comment translations exist. Script downloads are UTF-8 text files.

The scripts, the summary report and the Cleaning Plan JSON
(`metadata.appBuild`) name the app build that produced them. The same text is at
the foot of every step. Quote it when you report a problem.

### 17. Save And Reopen A Project

Two kinds of file leave the app:

- The **project file** (`<survey name>.cleaning-project.json`) holds your work, so
  that you can continue it later or on another computer.
- The **outputs** (Cleaning Plan JSON, scripts, summary report) are made from that
  work. Keep the Cleaning Plan with the scripts it produced.

**Save project**, **Open project** and **New project** are at the top of every
step. Saving downloads the project file; the app says "File prepared" because it
cannot tell whether the browser kept it, so check your downloads. The line beside
the buttons shows the revision, the saved revision and whether there are unsaved
changes. The project file holds the dictionary as imported: treat it as you treat
the dictionary. See [Project file](project-file.md).

Before unsaved work is replaced, by opening a file or starting a new project, the
app asks, and offers to save it first. Text pasted in the CSV box but not yet
imported, and a manual variable not yet added, are not part of the project and
are not saved.

The **Review history** lists imports, corrections, manual variables, rule
decisions, preset changes, openings and savings, with the time and revision. It
is saved in the project file and names no person.

### 18. Open A Cleaning Plan

**Open project** also takes a Cleaning Plan JSON, from version 0.9.0 on. It makes
a new project from what the plan records, and lists what could not be restored
and what to check. A plan holds less than a project file: see
[Opening a Cleaning Plan](project-file.md#opening-a-cleaning-plan).

A file that cannot be read is refused with the reason, and the current work stays
as it was.

### 19. Autosave, Recovery And Stored Data

While you work, the app keeps a copy **in this browser, on this device**. The line
under the project buttons says when it was kept, or why it could not be. It is not
a project file: save one to keep your work for certain.

After a refresh or a new visit the app lists the stored copies and asks. Choose
**Restore**, or **Start afresh**, which deletes nothing. Anyone using your account
on this device can read the copies. Use **Delete stored data** on a shared
computer, or **Turn autosave off** before you start. At most 5 copies of closed
tabs are kept, for up to 30 days. Details:
[Autosave and recovery](project-file.md#autosave-and-recovery).

### 20. Updating The App

When a new version is ready the app says so and waits. **Update now** keeps your
work, reloads the tab and offers to restore it. **Later** changes nothing.

## Plain-Language Terms

- **Variable type**: the kind of values a variable contains, such as continuous,
  count, binary, nominal, ordinal, string, date, time, weight, identifier, or
  geographic code.
- **Variable role**: how the variable is used in survey processing, such as
  identifier, weight, stratum, primary sampling unit, analysis, auxiliary,
  derived, or metadata.
- **Structural missingness**: a value is missing because the questionnaire route
  made the question not applicable, such as a valid skip pattern.
- **Outlier**: a value that is unusually high, low, or otherwise unexpected and
  should be reviewed before treatment.
- **Imputation**: filling missing values using a documented method. The app
  treats imputation as review-required because it can affect estimates.
- **Cleaning Plan**: the language-neutral plan that records variables, selected
  cleaning steps, assumptions, warnings, citations, and renderer support.
- **Renderer**: code that converts the Cleaning Plan into SPSS, Stata, R, or
  Python syntax.
- **Rule**: a transparent recommendation for a check, flag, warning, label, or
  treatment step based on imported metadata.

## Offline Use

Open the app once while online so the browser can cache the app shell. After
that first successful load, supported browsers can reopen the app offline. The
demo dictionary, pasted/uploaded dictionaries, rule review, Cleaning Plan
generation, syntax preview, and downloads all work locally.

A new version waits until you ask for it. See
[Offline Mode](offline-mode.md#updates).

Generated syntax must be reviewed before production use.

See [Official Statistics Review Guide](official-statistics-review.md) for the
reviewer checklist, imputation validation notes, and documentation expectations.
