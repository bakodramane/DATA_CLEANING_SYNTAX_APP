# Adding A Renderer

Renderers convert a language-neutral Cleaning Plan into version-aware syntax.
The first release includes SPSS v18, Stata v14, R, and Python renderers.

## Renderer Location

Renderer code lives in:

```text
src/renderers
```

Renderer tests live in:

```text
tests/renderers
```

## Renderer Principles

A renderer should:

- preserve Cleaning Plan step order;
- add comments before every substantive step;
- include rationales and citation keys;
- make unsupported or partial behavior visible;
- avoid silent deletion or overwriting;
- generate reproducible, reviewable code;
- keep output deterministic for the same Cleaning Plan.

## Adding Support For A Step

1. Identify the Cleaning Plan `type` to render.
2. Add helper functions when language-specific quoting, labels, or missing-value
   syntax needs care.
3. Generate comments that explain the rule, rationale, review status, and
   citation keys.
4. Add warning comments for partial support.
5. Update renderer capability expectations if needed.
6. Add focused tests and golden fragments.

## Conditions And User Text

Never copy condition text into a command. Get the condition from
`stepCondition`, translate it with `translateCondition`, and for a
`requires_adaptation` result emit `renderAdaptationNote` and no flag. Pass user
text that goes into comments through `sanitizeCommentText` (values given to
`rendererComment` already are).

## Record What Each Check Has

Every check must be recorded where its lines are written, with
`context.coverage` (`coverage.ts`): `executable` with the flags it creates, or
`adaptation` or `unavailable` with a reason. A check that is not recorded never
counts as executable. Add a `verification.ts` entry that says what has been run.

## Output Names

Never build an output name in a renderer. Ask `createOutputNames(plan)`
(`src/renderers/outputNames.ts`) for it, add a kind there if a new object is
created, and quote variable names the language cannot take bare.

## Adding A Future Target Language

A new target language should include:

- a target language identifier in `src/core`;
- UI labels and download extension mapping in `src/app/state/appState.ts`;
- renderer implementation in `src/renderers`;
- tests for all supported step types;
- capability matrix support;
- documentation of limitations.

Do not add a target language without tests for generated syntax and clear notes
for unsupported Cleaning Plan steps.
