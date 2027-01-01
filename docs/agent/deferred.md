# Deferred work: optional assistant and timing log

**Status: on hold. Do not start work from this file.** The owner will say when it opens. The principles, working rules, and report format in [brief.md](brief.md) will apply, and its packages WP0 to WP6 come first.

## D1. Optional assistant

Build, outside `src/core` and `src/renderers`:

- A provider interface with three implementations: a deterministic mock for tests, a local or institution-managed endpoint, and a hosted provider behind a build flag. No credential is ever part of the bundle. Assisted features ship in a separate build profile, so that the offline build keeps its strict Content Security Policy.
- A structured suggestion: variable IDs, approved rule ID, typed parameters, evidence with a source reference to the dictionary entry, rationale, and uncertainty. The analyst can accept, edit, reject, or defer. Every suggestion passes through the existing rule and plan validation. Unknown IDs, invalid parameters, and blocked actions are rejected. Unsupported checks become review notes.
- Dictionary interpretation: the assistant asks about ambiguous columns, roles, units, and missing codes, citing the entry concerned. It makes no silent edits.
- Natural-language rule requests: the analyst describes a check, and the assistant returns a structured candidate plus the missing variables or ambiguous definitions.
- Anomaly explanation from imported aggregate results only. With no results, show "not run". Every count quoted matches a recorded check. A flag alone never supports a causal claim.
- A disclosure preview showing the exact payload, with explicit approval per request. Raw files, records, free-text notes, and identifying labels are excluded by default, and the minimum cell size applies to counts.
- Dictionary text is untrusted input. Model output can become a suggestion and nothing else. No model-supplied code is executed or written into scripts.
- Refusal, timeout, and malformed output leave the manual workflow intact.
- Provenance: every accepted suggestion is recorded in the review history with provider, model identifier, prompt-template version, time, and the reviewer's decision.
- An evaluation set of synthetic English and French dictionaries with expected suggestions and known traps: labels without units, age in months or years, contradictory ranges, bait for invented rules, adversarial instructions inside labels, and protected variables. A script reports correct, false, and missed suggestions by language. It runs against the mock in CI and against real providers on demand.

Acceptance:

- Identical approved plans produce identical scripts with the assistant on or off.
- Across the evaluation set, no outbound request is made without approval, and no protected-variable rule is bypassed.
- A label without a unit triggers a question. A missing-code proposal cites its entry.

## D2. Timing log

A local, opt-in log of time per step and counts of accepted, edited, rejected, and deferred suggestions, which the user exports as a file. Nothing is transmitted.

## D3. Comparing survey rounds

Import a new round's dictionary against a saved project. Report variables added, removed, possibly renamed, and changed in label, codes, or range. Carry forward decisions on unchanged variables, and require review of the changed ones.

Acceptance: a second-round dictionary with one renamed, one removed, and one recoded variable produces the expected comparison and carries forward the rest.
