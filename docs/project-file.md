# Project file

A project file holds the analyst's work, so that it can be opened again later. It is separate from
the Cleaning Plan, which is generated from it. Save and open one with **Save project** and **Open
project**, on every step ([user guide](user-guide.md#17-save-and-reopen-a-project)). This page
describes the format and the code that reads it (`src/app/state/project/`).

## What it holds

JSON, named `<survey name>.cleaning-project.json`, marked
`"format": "data-cleaning-syntax-project"`.

| Field                            | Content                                                         |
| -------------------------------- | --------------------------------------------------------------- |
| `schemaVersion`                  | Version of this format, now 2.                                  |
| `appBuild`, `ruleLibraryVersion` | What saved the file.                                            |
| `projectId`, `createdAt`         | Random UUID and creation time, both fixed.                      |
| `revision`                       | See below.                                                      |
| `language`                       | Interface language; script comments depend on it.               |
| `project`                        | Survey details, notes, methodology preset and target languages. |
| `variables`                      | Variables with internal IDs, sources, imported type and role.   |
| `overrides`, `removedDecisions`  | Analyst decisions, including those of removed variables.        |
| `nextVariableNumber`             | So that an ID is never given twice.                             |
| `record`                         | Record unit, key (variable IDs), lost key names, check choice.  |
| `consistencyRules`               | Comparison rules: name, condition, reason, selected, variables. |
| `nextRuleNumber`                 | So that a rule ID is never given twice.                         |
| `importWarnings`                 | Warnings of the last import.                                    |
| `history`                        | Review history.                                                 |

Only inputs are stored. The rule selection, the plan and the scripts are derived on opening, so a
file cannot hold a step that the rules and protections would not give. The file holds no data
records. It does hold the dictionary as imported, including unmapped columns: treat it like the
dictionary.

The review history lists imports, corrections, manual additions, edits and removals, rule
decisions, preset changes, openings and savings: time, revision, a code and its parameters. It has
no user or device name. It keeps the last 500 entries and counts the ones dropped. A run of the same
event on the same item, and a run of preset changes, keeps only the last entry.

## Revision

The revision is 1 for a new project and rises by 1 with each change of content: interface language,
project details, notes, preset, targets, variables, overrides, removed decisions, record unit, key
or comparison rules. Navigation,
saving, import warnings and history do not change it. It counts changes, not savings, so typing a
name raises it several times, and undoing a change raises it again.

A number alone cannot be unique: open revision 3 twice, edit each differently, and both are
revision 4. The plan therefore carries `metadata.projectRevision` together with
`metadata.contentFingerprint`, a 16-character hash of the content, and each script header shows
both. Outputs are the same revision only when both agree. The fingerprint is computed, not read from
the file, so a file edited by hand gets its own. It is not a signature and does not prove who made a
file. Alternative not taken: a new project ID on the first edit after opening, which would end the
stable ID.

The plan also carries `metadata.checksFingerprint`, the same hash without the interface language,
for the results file of the R results script.

## Identical outputs

The plan ID is `project-<projectId>` and `createdAt` is the project's creation time. The same saved
revision, opened with the same app build, gives a byte-identical plan and summary, and scripts that
differ only in the `Generation timestamp` line. A different app build or rule library gives a
notice.

## Opening

A file is read and checked whole before anything on screen changes; a refused file changes
nothing. The app asks before replacing unsaved work. A file is treated as untrusted. It is refused, with the reason in English or French, when it is
larger than 20 MB, is not UTF-8 JSON, is nested more than 32 deep, uses `__proto__`, `constructor`
or `prototype` as a key (except as a
dictionary column name in a plan), holds a non-finite number or an impossible date, repeats a variable ID, has
IDs that disagree, or does not match the schema. **Unknown fields are refused**, not ignored, so
that nothing is lost without notice. An unknown preset, type, role or target language is refused. A
file of a newer schema version is refused.

Decisions on a rule that the app does not have are kept, have no effect, and are listed.
Protections are applied to every decision read from a file. Repeated variable names are held as the
app holds them: the plan does not validate and no script is made.

The dictionary's columns are stored as `[name, value]` pairs, so a column may have any name,
including `constructor` or `__proto__`. Saving refuses to write a file that could not be opened,
for example one over the size limit.

## Opening a Cleaning Plan

A plan from 0.9.0 or later becomes a new project with a new ID. Variables, title, notes and the
recorded preset are recovered. Where the rules of a variable's steps differ from the preset's
defaults, the difference is recorded as a decision and listed. NEEDS_STATISTICAL_REVIEW: the
alternative is to apply the preset defaults and only list the differences.

Not recorded in a plan, and listed on opening: target languages (all four are selected), the comment
language (the current one is used), country or organisation, survey year, whether a selection was
the analyst's and why a rule was left out, import warnings, types and roles as first imported,
removed variables, comparison rules that were not selected, and the review history.

The record unit, key, duplicate-check choice and selected comparison rules are recovered from a plan
that records them (`record`, and steps with `parameters.source: "analyst"`). A plan made before
does not: a notice asks for the unit and key, and none is guessed.

Each step of the plan that the new project does not give again is listed as not restored, and each
whose settings differ, such as a limit edited by hand, as differing. Settings changed by hand in a
plan are not carried over.

## Imported results

Project schema version 2 has an optional `results` field: the counts of one imported results file.
It was added to version 2 without a new version because version 2 has not been released; version 2
files without it open as before. The file then holds exact counts, including small ones: treat it as
confidential.

An import is read as untrusted input (size, depth, keys, encoding, the
[results schema](schemas/results-v1.schema.json), then coded rules on counts and reasons) and is
compared with the plan before anything changes. It is refused when it is from another project; when
its checks fingerprint or content fingerprint does not fit the project as it is now; when it has no
identity (a script made without a saved project); when an entry is repeated, missing or not in the
plan, or its availability contradicts the plan; when counts are not whole numbers from zero to the
largest safe integer, do not add up to the rows, or more are flagged than eligible; when a check
that did not complete has counts, or a completed one lacks them or has none eligible; when a reason
does not fit its status; when it is weighted, newer, or another kind of file.

The interface language is the one difference allowed: the checks are the same, and the app says
which language the script had. A change undone also leaves the checks the same, although the
revision is higher; the app then says which revision the script had.

Importing raises no revision, counts as unsaved work and adds the run ID, without counts, to the
review history. Opening or restoring a project runs the same checks again: results that no longer
fit are kept, shown as out of date with the reason, and listed on opening; a results section that is
not consistent in itself is not taken in, and this is said. No other part of the project is affected.

## Autosave and recovery

Autosave keeps a copy of the work **in this browser, on this device**. It is on unless turned off,
writes about half a second after a change and again when the page is hidden, and is not a project
file: "unsaved changes" stays until a file is prepared.

**Where.** IndexedDB database `data-cleaning-syntax-app` of the app's origin. `localStorage` holds
only a few megabytes, less than a large dictionary, so it keeps only the language and whether
autosave is on. Anyone using the same account on the device can read the copy. Private windows
discard it when closed, and a browser may remove it when short of space.

**What.** The project file content, including the counts of imported results, the step on screen, a half-filled manual variable, a half-written comparison rule, and pasted
text that is not yet imported **only when it reads as a dictionary**: other text could be rows of
data, which are never stored. No observation data are stored. The screen says whether the copy was
kept and when, or why not (storage full, blocked, failed); the app works without it. Leaving the
page asks for confirmation only when neither a file nor autosave holds the work.

**Tabs.** Each page writes its own copy, so tabs never overwrite each other. A page marks its copy
as in use with a browser lock, and copies of open tabs are not offered elsewhere. Where a browser
has no such locks, every copy is offered and none is removed on restoring.

**Recovery.** On loading, copies of closed pages are listed with survey name, revision, time and
saved state. Nothing is restored until the analyst chooses. **Start afresh** (or Escape) deletes
nothing. **Restore** moves the copy to the new page, removing the old one only in the same
transaction that writes the new one. A copy that cannot be read (damaged, altered, or from a newer
schema) is reported, and can be downloaded or deleted. Stored copies are read through the same
checks as a file.

**Bounds.** When the app is loaded, copies older than 30 days are removed, and so are copies of
closed pages beyond the newest 5. Where the browser has no locks, by age only, since an open tab's
copy could be counted. The stored-data text and the recovery dialog state these limits, and say how
many copies that load removed.

**Deleting.** **Delete stored data**, on every step, removes all copies, those of other tabs
included, after confirmation. Autosave then stays off in every open tab until it is turned on, a
project is started or opened, or the page is loaded again, so that the deleted work is not written
straight back. The language and autosave choices, the offline app files and downloaded files stay.
A confirmed deletion is not lost by closing or reloading the page at once. The request is first
written to `localStorage`, then carried out in IndexedDB, and is forgotten only when done. Every tab
carries out an outstanding request before it reads, offers or writes anything, and another open tab
does so as soon as the request appears. While it is outstanding nothing more is stored; a failure is
said as such and tried again at the next use or opening. Where the browser blocks `localStorage`, the
request lasts only as long as the page, which asks before closing until the deletion is done.

**Turn autosave off** stops new copies and deletes none.

## WP4 acceptance tests

| Acceptance test                                                                                | Named tests                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A project with imported and manual variables, overrides and French reopens offline unchanged.  | `tests/e2e/projectFile.spec.ts` "a saved project reopens elsewhere and gives the same outputs"                                                                                          |
| An invalid file is refused and current work is untouched.                                      | `projectFile.spec.ts` "a refused file leaves the work as it was"; `tests/app/projectFile.test.ts` (refusal cases)                                                                       |
| The same saved revision gives identical plan and scripts, apart from the generation-time line. | `projectFile.spec.ts` (as the first row); `tests/app/projectFile.test.ts` (round trip)                                                                                                  |
| A refresh during review offers to restore the session.                                         | `tests/e2e/autosave.spec.ts` "a refresh during review offers to restore (English)" and "(offline, French)"; offline only on the production builds, the development server cannot reload |

Browser tests run on the development server and on both production builds.

## Schemas and migration

- [`schemas/project-v2.schema.json`](schemas/project-v2.schema.json), written now
- [`schemas/project-v1.schema.json`](schemas/project-v1.schema.json), read and migrated
- [`schemas/cleaning-plan-v1.schema.json`](schemas/cleaning-plan-v1.schema.json)

Both are JSON Schema draft 2020-12 and are built into the app, which fetches nothing. The app checks
them with its own small validator, without `eval`; the tests compare it with Ajv. Some checks (size,
depth, keys, dates, IDs) are outside the schema.

A new format takes the next `schemaVersion`, a new schema file, and a step in
`PROJECT_MIGRATIONS` from the version before. Steps run in turn, then the result is validated.

Version 2 adds `record`, `consistencyRules` and `nextRuleNumber`. A version 1 file is first checked
against its own schema, so that the migration cannot write over a field it holds, then opens with an
empty record, no rules, its variables and decisions unchanged, and a notice that duplicate checks
need the unit and key. A decision to leave the identifier rule off stays and is listed. The plan
schema stays version 1: `record` is an added, optional field. Older apps refuse version 2 files.
