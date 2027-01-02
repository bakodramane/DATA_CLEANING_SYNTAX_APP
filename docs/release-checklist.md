# Release Checklist

Use this checklist before tagging a public release.

Tick the boxes for the release being prepared. An earlier release's results do
not carry over.

## Quality Checks

- [ ] `npm run lint` passes.
- [ ] `npm run format` passes.
- [ ] `npm test` passes.
- [ ] `npm run test:e2e` passes.
- [ ] `npm run test:production` passes.
- [ ] `npm run test:exec` passes.
- [ ] CI passes on the release commit.
- [ ] `npm run build` passes.
- [ ] `npm audit --omit=dev` passes.
- [ ] Production build emits PWA assets, including `manifest.webmanifest` and
      `sw.js`.

## Production Smoke Check

- [ ] Production preview opens.
- [ ] Default UI language is English.
- [ ] English workflow guidance appears on each wizard step.
- [ ] Default English syntax comments appear.
- [ ] Language selector switches to French.
- [ ] French workflow guidance appears after language switching.
- [ ] Selected UI language persists after reload.
- [ ] Workflow state is preserved when switching language.
- [ ] Syntax preview comments switch to French.
- [ ] Generated executable syntax remains stable across language switching.
- [ ] Script downloads use selected-language comments.
- [ ] Demo dictionary loads.
- [ ] CSV paste works.
- [ ] Excel upload works.
- [ ] Manual variables can be added, edited, removed, and validated.
- [ ] DDI XML upload works.
- [ ] Stata `.dta` upload works or returns a safe fallback warning.
- [ ] SPSS `.sav` upload works or returns a safe fallback warning.
- [ ] SPSS/Stata privacy warning is visible before package-file import.
- [ ] Import warnings are grouped separately from validation and methodology
      warnings.
- [ ] Empty states explain the next action when variables, rules, Cleaning Plan,
      syntax preview, warnings, or blocked rules are absent.
- [ ] DDI-imported variables appear in Variable review.
- [ ] Package-imported variables appear in Variable review when direct metadata
      extraction succeeds.
- [ ] Detected types and roles can be corrected.
- [ ] Rules generate from DDI-imported variables.
- [ ] Variable review works.
- [ ] Rule review works.
- [ ] Methodology preset selector appears in Rule Review.
- [ ] Each methodology preset can be selected.
- [ ] Rule defaults update when switching presets.
- [ ] Documentation/reporting only excludes imputation and outlier rules by
      default.
- [ ] Basic validation excludes imputation and outlier rules by default.
- [ ] Validation + outlier review selects outlier flags but excludes imputation
      by default.
- [ ] Analysis-ready with imputation suggestions selects eligible imputation
      suggestions and keeps review warnings visible.
- [ ] Hard protections remain enforced under all presets.
- [ ] Cleaning Plan preview works.
- [ ] SPSS v18 syntax preview renders.
- [ ] Stata v14 syntax preview renders.
- [ ] R syntax preview renders.
- [ ] Python syntax preview renders.
- [ ] Cleaning Plan JSON downloads.
- [ ] SPSS syntax downloads.
- [ ] Stata `.do` downloads.
- [ ] R script downloads.
- [ ] Python script downloads.
- [ ] Summary report downloads.
- [ ] Summary report includes the selected methodology preset, included rule
      families, excluded rule families, and the user-review warning.
- [ ] Export descriptions explain Cleaning Plan JSON, SPSS syntax, Stata
      do-file, R script, Python script, and summary report purposes.
- [ ] Offline reload opens the app shell after first load.

## Notes For Multilingual UI Releases

Before release, verify that English remains the default language, French UI
text appears in the main workflow, the selected language is stored locally in
the browser, French rule/reviewer text appears in rule review, Cleaning Plan
preview, and the summary report, and no backend, telemetry, external
translation API, or AI-assisted translation is introduced. Generated SPSS,
Stata, R, and Python comments should follow the selected UI language where
local renderer-comment translations exist. Executable syntax, variable names,
commands, package names, function names, citation keys, and user-entered labels
or value labels must remain unchanged. Generated script files should be UTF-8.
Also verify that step guidance, empty states, warning headings, validation
all-clear messages, and export descriptions are translated in English and
French.

## Public Demo Smoke Check

- [ ] GitHub Pages source is configured for GitHub Actions.
- [ ] Manual **Deploy GitHub Pages** workflow completes successfully.
- [ ] Public demo opens at
      `https://bakodramane.github.io/DATA_CLEANING_SYNTAX_APP/`.
- [ ] Public `manifest.webmanifest` is available.
- [ ] Public `sw.js` is available.
- [ ] Service worker registers from the deployed site.
- [ ] Public demo workflow works.
- [ ] Public CSV paste, Excel upload, manual entry, DDI XML upload, `.sav`, and
      `.dta` paths behave correctly with synthetic fixtures.
- [ ] Public offline reload works after first load.

## Documentation

- [ ] README updated.
- [ ] User guide updated.
- [ ] Importer support matrix updated.
- [ ] Renderer support matrix updated.
- [ ] Architecture documentation updated.
- [ ] Methodology documentation updated.
- [ ] References checked.
- [ ] Offline/PWA documentation updated.
- [ ] Contributor guide updated.
- [ ] Rule and renderer contribution docs updated.
- [ ] GitHub Pages setup documented.
- [ ] GitHub Pages deployment validation documented.
- [ ] Screenshots added or placeholders documented.

## Release Metadata

- [ ] Version updated.
- [ ] Changelog updated.
- [ ] Release notes drafted.
- [ ] Working tree clean at tagging time.
- [ ] Release tag created.
- [ ] Release tag pushed.

## Notes For DDI XML Releases

DDI XML support is an MVP DDI Codebook importer. Before release, verify that
users are told to review detected types, roles, value labels, missing codes, and
valid ranges, and that unsupported DDI structures produce warnings or preserved
source notes rather than silent data loss.

## Notes For SPSS And Stata Package Imports

SPSS `.sav` and Stata `.dta` files may contain full confidential microdata.
Before release, verify that the UI warning is visible, package importers run
locally in the browser, observation-level records are not imported into app
state, unsupported or malformed files return the CSV/Excel dictionary fallback
message, and documentation recommends exported metadata dictionaries when
confidentiality rules prohibit opening full data files.

## Notes For Renderer Releases

Renderer syntax is a reviewable draft and must not be treated as executed or
validated output. Before release, verify that partial and unsupported behavior is
visible in both returned renderer warnings and generated script comments, that
full-file golden tests cover representative Cleaning Plans for SPSS v18, Stata
v14, R, and Python, and that generated scripts do not silently delete records,
treat outliers, impute identifiers, or impute structural missing values.
For multilingual renderer releases, also verify that English and French outputs
only differ in generated full-line comments where practical, and that
unsupported-step comments appear in the selected language.
