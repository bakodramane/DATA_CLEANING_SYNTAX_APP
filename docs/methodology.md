# Methodology

This document explains the statistical editing principles behind the generated
Cleaning Plan steps. It is written for official statisticians, survey staff, and
data managers who may not have advanced statistical training.

The app generates reviewable syntax from metadata. It does not inspect the
dataset itself, run models, or make final editing decisions.

## What The App Does Well

- Converts survey metadata into a transparent, language-neutral Cleaning Plan.
- Preserves variable labels, value labels, missing codes, ranges, roles, and
  source notes where the importer can detect them.
- Generates reviewable first-draft syntax for SPSS v18, Stata v14, R, and
  Python.
- Flags range, domain, duplicate-identifier, routing, missingness, and outlier
  review items without silently changing records.
- Protects identifiers, survey design variables, and structural missingness
  from imputation-style treatment.
- Documents assumptions, citations, renderer limitations, and unsupported steps
  directly in the Cleaning Plan and generated syntax.

## What The App Does Not Automate

- It does not read or profile observation-level microdata for cleaning
  decisions.
- It does not execute SPSS, Stata, R, or Python code.
- It does not decide whether a flagged value is an error, a valid rare case, or
  a value needing treatment.
- It does not delete records, cap values, winsorise values, or overwrite source
  variables automatically.
- It does not choose final imputation models, donor pools, variance methods, or
  official production parameters.
- It does not replace survey-processing governance, disclosure review,
  reproducibility checks, or subject-matter sign-off.

## Data Editing As Review, Selection, And Treatment

Statistical data editing usually involves:

1. **Review**: identify possible problems, such as values outside a valid range.
2. **Selection**: decide which flagged cases need attention.
3. **Treatment**: document the approved action, such as correction, recoding,
   imputation, or no change.

The app defaults to review and documentation. It prefers flags, warnings, and
plain-language rationales over silent deletion or automatic overwriting.

## Guided Methodology Presets

Methodology presets help non-expert users choose a conservative starting point
for rule selection. A preset controls which rule families are selected by
default; it does not approve the rules, execute scripts, or prevent manual
review. Users can still select or deselect individual rules before generating a
Cleaning Plan. These choices are kept across preset changes and metadata edits,
and never override a protection.

- **Documentation/reporting only** focuses on variable labels, value labels,
  metadata traceability, audit notes, and the summary report. It leaves
  validation, outlier, and imputation rules unselected by default.
- **Basic validation only** selects labels, missing-value declarations, range
  checks, domain checks, structural-missingness protection, skip-pattern
  checks, identifier checks, and design-variable warnings. It leaves
  outlier and imputation rules unselected.
- **Validation + outlier review** adds transparent outlier flags for eligible
  numeric variables. It does not select deletion, capping, winsorisation, or
  imputation.
- **Analysis-ready with imputation suggestions** adds missingness diagnosis and
  conservative imputation suggestions where the metadata supports them. These
  suggestions remain review-required and may be partial in some renderers.

All presets preserve hard protections. Identifiers must not be imputed,
structural missing values must not be treated as item nonresponse, and survey
design variables must not be modified without specialist review.

## Structural Missingness Versus Item Nonresponse

Structural missingness occurs when a questionnaire route makes a question not
applicable. Item nonresponse occurs when a question was applicable but no valid
answer was recorded.

The app protects structural missingness because valid skip patterns should not
be treated as ordinary nonresponse. Imputing a structurally missing value can
create impossible or misleading records.

## Range Checks

Range checks flag numeric, date, time, weight, or count values that fall outside
metadata-defined minimum and maximum bounds. A value outside a range is not
automatically wrong; it is a review item that needs a subject-matter decision.

A variable gets one range check. It uses the dictionary limits; the
non-negative rule supplies a minimum of 0 only when the dictionary gives none.

## Output Names

Every name a script creates (flags, indicators, working values and imputation
outputs) is at most 32 characters, unique ignoring case, different from every
dictionary variable, and the same in all four languages. A script header lists
each name with its step and source variables. Long names keep the start of the
variable name and a short suffix; a number is added when needed. Columns in the
data that are not in the dictionary cannot be checked for name clashes.

Reserved or over-long variable names are quoted in R. Stata and SPSS data cannot
hold them, so the plan and those scripts warn and the variable must be renamed.

SPSS declares at most three missing values, or a range and one value. With more
codes the script uses a range only for consecutive integer codes of a discrete
variable. Otherwise it recodes them to system missing (blank for text) in the
working file, and the reason for missingness is lost.

## Domain Checks

Domain checks flag categorical values that are not listed in documented value
labels or declared valid codes. They help find coding mistakes, unexpected
categories, and metadata mismatches.

## Consistency Checks

Consistency checks compare related variables, such as dates that should follow a
known order. The first release documents some consistency rule types as planned
or unsupported when the required relationship is not fully defined by metadata.

## Supported Conditions

Skip patterns, structural rules and consistency checks are written as text. A
skip pattern states when the question applies; a consistency condition states
what to flag. The whole text must be a supported condition:

- a variable compared with a value or another variable: `==` (or `=`), `!=` (or
  `<>`), `<`, `<=`, `>`, `>=`;
- membership: `age in 1..4` (inclusive range), `sex in (1, 2)`, `not in`;
- missing tests: `crop missing`, `crop not missing`, `missing(crop)`;
- `and` (`&`, `&&`), `or` (`|`, `||`), `not (...)` (`!(...)`) and brackets.
  `and` binds before `or`.

Variable names are case-sensitive. Text values are quoted.

Any other text, an unknown variable, a comparison that does not fit a variable's
type, a test of a declared missing code, or several different conditions for one
variable gives no check. The script holds a comment with the original text, the
plan shows a warning, and the step counts as **requires adaptation**. Dates and
times support missing tests only.

## Flags

A flag is **1** for a certain breach; otherwise **missing** when a variable the
check needs is missing; otherwise **0**. A record that cannot be assessed counts
neither as a breach nor as a pass. Count breaches with `== 1` (`= 1` in SPSS);
the denominator is the records whose flag is not missing. Missingness indicators
and missing-identifier flags are always 1 or 0.

For a condition, the scripts work out two questions from the values present:
is it certainly true, and is it certainly false. A comparison is either only
when its operands are present. `and` is true when all parts are true and false
when any part is false; `or` the reverse; `not` swaps them; `x missing` is
always known. A consistency or structural flag is 1 when the condition is
certainly true, a skip flag when it is certainly false (skip and structural
flags also need the target to be present). No language's own missing-value logic
decides a result.

Missing means system missing, a declared code once declared, and empty or
space-only text. Case tables are in `docs/semantics.md`.

## Duplicate Identifier Checks

Identifiers support record linkage, deduplication, and audit trails. Duplicate
records are checked on the record key the analyst chooses, which may combine
several variables, and never guessed or applied to one identifier of a composite
key. The check writes a duplicate flag and a separate missing-key flag; a record
with any key part blank has a missing duplicate flag, and never makes a complete
record a duplicate. Each identifier also has its own blank check. With no key,
no duplicate check is made and the outputs say so. Imputation-style treatment of identifiers is blocked.

## Outlier Flagging

Outliers are unusual values that may be errors, genuine rare cases, or values
that require special treatment. The app includes transparent first-pass outlier
flags such as Tukey fences and median absolute deviation based checks. It does
not delete, cap, winsorise, or replace outliers automatically.

All four languages use the same limits: quartiles interpolated linearly at
`(n-1)p + 1` (type 7), and the median absolute deviation times 1.4826. Limits
use every valid value in the file. With fewer than 20 valid values, or a spread
of zero, the flag is missing for every record of that variable and the script
says so when it runs. SPSS and Stata sort the data to compute the limits and
then restore the record order.

## Missingness Diagnosis

Missingness diagnosis summarises missing values before treatment decisions are
made. This helps distinguish complete records, item nonresponse, declared
missing codes, and structural missingness.

## Imputation Cautions

Imputation can support analysis when item nonresponse is present, but it can
also affect estimates, variance, and relationships between variables. The app
treats imputation as review-required. Some renderers provide partial syntax for
common approaches, but generated imputation code must be checked by a qualified
analyst before production use.

Renderer support differs by target language. R and Stata examples are closer to
standard multiple-imputation workflows, but still need analyst review. SPSS
syntax may require licensed functionality. Python output uses practical
single-workflow examples, such as scikit-learn imputation templates, and must
not be treated as full Rubin-style multiple-imputation inference or pooled
analysis.

## Reviewing Generated Syntax

Generated syntax should be treated as a documented draft. Before production use,
statisticians should:

1. Compare every variable name, type, role, label, and missing code against the
   approved questionnaire and data dictionary.
2. Confirm that skip patterns and structural missing rules match the final
   questionnaire routing, including universe restrictions and derived routes.
3. Review every flag variable created by the generated syntax before deciding
   whether correction, recoding, imputation, or no action is appropriate.
4. Check that outlier syntax creates flags only and does not delete, cap, or
   replace values.
5. Confirm that identifiers, weights, strata, PSUs, and structural missing
   values are excluded from imputation or automatic treatment.
6. Run the syntax first on a controlled test copy, compare record counts and
   summary statistics before and after each section, and archive the logs.

## Validating Imputation Choices

The app can render imputation review templates, but the statistical method must
be approved outside the app. Validation should document:

- which variables are eligible for imputation and why;
- which missing-value categories are included, excluding structural missingness;
- which predictors, stratification variables, donor classes, or models are used;
- whether weights, clustering, stratification, and domain estimation affect the
  imputation approach;
- diagnostics comparing observed and imputed distributions;
- sensitivity checks against simpler alternatives, such as no imputation or
  deterministic editing where appropriate;
- whether variance estimation, replicate weights, or pooled estimates are
  handled correctly in the analyst's production environment;
- the statistician who reviewed and approved the final imputation choice.

## Documenting Edits In Official Workflows

Generated syntax should be stored with the Cleaning Plan JSON, the source
dictionary, reviewer notes, execution logs, and version identifiers. Official
survey teams should record:

- the source metadata version used to generate the plan;
- all manual changes to variable types, roles, missing codes, ranges, and skip
  patterns;
- the reason for each accepted edit or imputation decision;
- the number of records flagged by each check and the number treated;
- the retained original variable, edited variable, and flag or audit variable
  naming convention;
- the reviewer, approver, date, and production environment used;
- any unresolved warnings, unsupported renderer steps, or deviations from the
  generated draft.

## Reviewer Checklist

- Variable types checked.
- Missing codes checked.
- Structural missingness protected.
- Outliers flagged, not silently removed.
- Imputation reviewed by a statistician.
- Generated syntax reviewed before production use.

## Why Flagging Is The Default

Deleting or changing values without review can damage survey estimates and hide
audit evidence. The app therefore produces flags, comments, warnings, and
summary reports by default. Treatment steps are explicit and review-required.

## Protected Variables

Identifiers are protected because they are linkage and audit keys. Structural
missing values are protected because they can represent valid questionnaire
routing. Survey design variables, including weights, strata, and primary
sampling units, are protected because they affect design-based inference and
require specialist review before modification.

## Renderer Limitations

SPSS, Stata, R, and Python renderers include warnings when a Cleaning Plan step
is unsupported or only partially supported. Unsupported steps are documented in
comments rather than silently skipped. Generated scripts are intended as
transparent review drafts, not as certification that a method is statistically
appropriate for a particular survey.
