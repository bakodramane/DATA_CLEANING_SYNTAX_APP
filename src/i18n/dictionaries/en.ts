import type { TranslationDictionary } from '../types'

export const en: TranslationDictionary = {
  'app.title': 'Cleaning Syntax Generator',
  'app.subtitle': 'Survey data-cleaning workflow',
  'app.offlineFirst': 'Offline-first PWA',
  'app.language': 'Language',
  'app.language.english': 'English',
  'app.language.french': 'Francais',
  'app.languageSelector': 'Interface language',

  'common.back': 'Back',
  'common.continue': 'Continue',
  'common.add': 'Add',
  'common.edit': 'Edit',
  'common.remove': 'Remove',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.download': 'Download',
  'common.none': 'None',
  'common.more': '{count} more',
  'common.noMinimum': 'no minimum',
  'common.noMaximum': 'no maximum',
  'common.to': 'to',
  'common.ready': 'Ready',
  'common.review': 'Review',
  'common.warnings': 'Warnings',
  'common.warning': 'Warning',
  'common.citations': 'Citations',
  'common.filename': 'Filename',
  'common.extension': 'Extension',

  'workflow.aria': 'Workflow steps',
  'workflow.project': 'Project',
  'workflow.metadata': 'Metadata',
  'workflow.variables': 'Variables',
  'workflow.rules': 'Rules',
  'workflow.plan': 'Cleaning Plan',
  'workflow.syntax': 'Syntax',
  'workflow.export': 'Export',
  'workflow.step': 'Step {number}',

  'status.online': 'Online',
  'status.offline': 'Offline',
  'status.optional.notConfigured':
    'Online: optional template-pack updates are planned for a later version and are not configured yet.',
  'status.optional.offline':
    'Offline mode: core features continue to work locally. Optional template-pack updates are unavailable.',

  'project.title': 'Project information',
  'project.help':
    'The project name appears in generated scripts, file names, and the summary report so reviewers can identify the work.',
  'project.surveyName': 'Survey or project name',
  'project.country': 'Country or organisation',
  'project.year': 'Survey year',
  'project.notes': 'Project notes',
  'project.targetLanguages': 'Target syntax languages',

  'metadata.title': 'Metadata input',
  'metadata.help':
    'Paste CSV text, upload a local dictionary, load the demo, or add variables manually. Files are processed locally in your browser.',
  'metadata.loadDemo': 'Load demo household survey dictionary',
  'metadata.pasteCsv': 'Paste CSV dictionary text',
  'metadata.importPastedCsv': 'Import pasted CSV',
  'metadata.uploadLabel':
    'Upload CSV, Excel, DDI XML, Stata DTA, or SPSS SAV metadata',
  'metadata.privacyTitle': 'SPSS and Stata privacy warning',
  'metadata.privacyAria': 'SPSS and Stata privacy warning',
  'metadata.privacyWarning':
    "SPSS and Stata files may contain confidential microdata. This app processes files locally in your browser and attempts to extract metadata only. Review your organisation's confidentiality rules before opening data files.",
  'metadata.privacyPreference':
    'Prefer exported metadata dictionaries when confidentiality rules prohibit opening full data files.',
  'metadata.importSummary': 'Import summary',
  'metadata.importedVariables': 'Imported variables',
  'metadata.dictionaryRows': 'Dictionary rows',
  'metadata.unmappedColumns': 'Unmapped columns preserved',
  'metadata.mappingTitle': 'Detected column mapping',
  'metadata.importWarnings': 'Import warnings',
  'metadata.noImportWarnings':
    'No import warnings. Continue to Variable review and check the detected type and role.',
  'metadata.importError': 'Import error',
  'metadata.continueWithoutVariables':
    'Add, import, or load at least one variable before continuing.',
  'metadata.fileImportError': 'The metadata file could not be imported.',

  'manual.title': 'Manual variable entry',
  'manual.aria': 'Manual variable entry',
  'manual.help':
    "Add variables one by one when no dictionary file is available. Value labels and missing codes accept entries like 1=Male; 2=Female or -8=Don't know; -9=Refused.",
  'manual.variableName': 'Variable name',
  'manual.variableLabel': 'Variable label',
  'manual.variableType': 'Variable type',
  'manual.variableRole': 'Variable role',
  'manual.storageType': 'Storage type',
  'manual.allowedValues': 'Allowed values',
  'manual.valueLabels': 'Value labels',
  'manual.missingCodes': 'Missing-value codes',
  'manual.validMinimum': 'Valid minimum',
  'manual.validMaximum': 'Valid maximum',
  'manual.skipPatternNote': 'Skip-pattern note',
  'manual.userNotes': 'User notes',
  'manual.selectType': 'Select type',
  'manual.addVariable': 'Add manual variable',
  'manual.updateVariable': 'Update manual variable',
  'manual.cancelEdit': 'Cancel edit',
  'manual.validationTitle': 'Manual-entry validation',
  'manual.variables': 'Manual variables',

  'variables.title': 'Variable review',
  'variables.help':
    'Check each type and role because they determine which review rules and syntax are recommended.',
  'variables.empty':
    'No variables are ready to review yet. Add a manual variable, import a dictionary, or load the demo from Metadata input.',
  'variables.name': 'Name',
  'variables.label': 'Label',
  'variables.type': 'Type',
  'variables.role': 'Role',
  'variables.valueLabels': 'Value labels',
  'variables.missingCodes': 'Missing codes',
  'variables.validRange': 'Valid range',
  'variables.detectionNote': 'Detection note',
  'variables.typeFor': 'Type for {name}',
  'variables.roleFor': 'Role for {name}',
  'variables.noDetectionNotes': 'No detection notes recorded.',

  'rules.title': 'Rule recommendation review',
  'rules.help':
    'Rules are recommendations for reviewer-approved checks and documentation, not automatic cleaning actions.',
  'rules.empty':
    'No rule recommendations are available yet. Import or add variables, then return to this step.',
  'rules.noneSelected':
    'No rules are selected for this variable. Select the checks to include before previewing the plan.',
  'rules.groupSummary': '{recommended} recommended, {blocked} blocked',
  'rules.userReviewNeeded': 'User review needed',
  'rules.methodWarnings': 'Methodological warning',
  'rules.viewBlocked': 'View blocked rules and explanations',
  'rules.noBlocked':
    'No blocked rules for this variable. Continue reviewing selected recommendations.',

  'presets.title': 'Methodology preset',
  'presets.help':
    'Choose a conservative starting point for which rules are selected by default. You can still review and change individual rules.',
  'presets.useCase': 'Use case',
  'presets.includes': 'Includes',
  'presets.excludes': 'Excludes',
  'preset.documentation_only.name': 'Documentation/reporting only',
  'preset.documentation_only.description':
    'Keeps labels, metadata traceability, and reviewer documentation with minimal cleaning rules.',
  'preset.documentation_only.useCase':
    'Use when the immediate goal is audit documentation or handover, not analysis-ready cleaning.',
  'preset.documentation_only.caution':
    'Validation, outlier review, and imputation rules are left unselected by default.',
  'preset.basic_validation.name': 'Basic validation only',
  'preset.basic_validation.description':
    'Selects labels, missing-value declarations, range/domain checks, blank-identifier checks, the duplicate check on a chosen record key, and protection warnings.',
  'preset.basic_validation.useCase':
    'Use for first-pass metadata validation when treatment decisions are out of scope.',
  'preset.basic_validation.caution':
    'Outlier review and imputation suggestions are left unselected by default.',
  'preset.validation_outlier_review.name': 'Validation + outlier review',
  'preset.validation_outlier_review.description':
    'Adds transparent numeric outlier flags to basic validation without deletion or automatic treatment.',
  'preset.validation_outlier_review.useCase':
    'Use when reviewers need visible flags for unusual numeric values before deciding any treatment.',
  'preset.validation_outlier_review.caution':
    'Imputation and outlier treatment remain unselected; generated flags still require review.',
  'preset.analysis_ready_imputation.name':
    'Analysis-ready with imputation suggestions',
  'preset.analysis_ready_imputation.description':
    'Adds missingness diagnosis and conservative imputation suggestions where metadata and protections allow them.',
  'preset.analysis_ready_imputation.useCase':
    'Use when preparing an analysis dataset and reviewers are ready to assess imputation assumptions.',
  'preset.analysis_ready_imputation.caution':
    'Suggestions remain review-only; identifier, structural-missing, and design-variable protections still apply.',

  'plan.title': 'Cleaning Plan preview',
  'plan.help':
    'The Cleaning Plan is an auditable list of proposed checks, actions, assumptions, warnings, and citations.',
  'plan.empty':
    'No Cleaning Plan has been generated yet. Import variables, review rules, then continue to this step.',
  'plan.summary': 'Cleaning Plan summary',
  'plan.variables': 'Variables',
  'plan.cleaningSteps': 'Cleaning steps',
  'plan.validationStatus': 'Plan structure',
  'plan.validationMessages': 'Validation messages',
  'plan.validationErrors': 'Plan structure errors',
  'plan.validationWarnings': 'Plan warnings',
  'plan.noValidationErrors':
    'No errors in the plan structure. Scripts can be written. No data has been checked.',
  'plan.noValidationWarnings':
    'No warnings about the plan structure. No data has been checked. Continue to Syntax preview and review the generated scripts.',
  'plan.step': 'Step',
  'plan.type': 'Type',
  'plan.action': 'Action',
  'plan.rationale': 'Rationale',

  'syntax.title': 'Syntax preview',
  'syntax.help':
    'Each script is generated from the same Cleaning Plan and must be reviewed before production use.',
  'syntax.invalid':
    'Resolve Cleaning Plan validation errors before exporting syntax.',
  'syntax.languages': 'Syntax languages',
  'syntax.rendererWarnings': 'Renderer warnings',
  'syntax.generatedScript': '{language} generated script',
  'syntax.empty':
    'No syntax preview has been generated yet. Generate a valid Cleaning Plan and keep at least one target language selected.',
  'syntax.noRendererWarnings':
    'No renderer warnings for this script. The script has not been run; review the full code.',

  'export.title': 'Export and download',
  'export.help':
    'Download the reusable Cleaning Plan, generated scripts, and a plain-language summary for review.',
  'export.blocked':
    'Syntax downloads are blocked until validation errors are resolved.',
  'export.empty': 'Generate a Cleaning Plan before exporting.',

  'download.cleaningPlanJson': 'Cleaning Plan JSON',
  'download.cleaningPlanJsonDescription':
    'Reusable project configuration for audit, review, or later comparison.',
  'download.spssSyntax': 'SPSS syntax',
  'download.spssScriptDescription': 'Script for SPSS v18.',
  'download.stataDoFile': 'Stata do-file',
  'download.stataDoFileDescription': 'Script for Stata v14.',
  'resultsScript.title': 'R results script',
  'resultsScript.help':
    'Runs each check of the plan in R on the data as imported, on a copy, and writes a file of counts. The app has not run it and never sees your data. The file it writes holds exact counts, including small ones: treat it as confidential. It is offered whatever languages you chose.',
  'project.refusal.not_results': 'This is not a results file of this app.',
  'project.refusal.results_is_project':
    'This is a project file, not a results file. Open it with “Open project”.',
  'project.refusal.results_is_plan':
    'This is a Cleaning Plan, not a results file.',
  'project.refusal.results_newer':
    'The file uses results schema version {saved}. This app reads up to version {known}: open it with a newer version of the app.',
  'project.refusal.results_weighted':
    'The file says its counts are weighted. This app reads unweighted counts only.',
  'project.refusal.results_no_identity':
    'The file does not say which project revision it was made for. Download the results script from this project and run it again.',
  'project.refusal.results_bad_count':
    'A count is not a whole number of zero or more: {check}.',
  'project.refusal.results_duplicate_check': 'A check is given twice: {check}.',
  'project.refusal.results_counts_without_completion':
    'A check that did not complete holds counts: {check}.',
  'project.refusal.results_bad_reason':
    'A reason does not fit the status of its check: {check}.',
  'project.refusal.results_counts_missing':
    'The status is “completed” but a count is lacking: {check}.',
  'project.refusal.results_not_adding_up':
    'Eligible, not applicable and missing information do not add up to the number of rows: {check}.',
  'project.refusal.results_flagged_above_eligible':
    'More records are flagged than were eligible: {check}.',
  'project.refusal.results_nothing_eligible':
    'A check is called completed with no eligible record: {check}.',
  'project.refusal.results_other_project':
    'These results were made for a different project, not this one.',
  'project.refusal.results_no_plan':
    'There is no valid Cleaning Plan to compare the results with.',
  'project.refusal.results_other_revision':
    'These results are for the checks of revision {saved}, which differ from those of revision {current}. Run the current results script again.',
  'project.refusal.results_unknown_check':
    'The file holds a check that is not in the plan: {check}.',
  'project.refusal.results_missing_check':
    'A check of the plan is missing from the file: {check}.',
  'project.refusal.results_availability':
    'The file and the plan disagree on whether this check can be run: {check}.',
  'history.results_imported': 'Results imported (run {run}).',
  'project.notice.results_not_read':
    'The results stored in this file were not taken in, and will not be in the next file you save. {reason}',
  'project.notice.results_not_current':
    'The results stored with this project are kept but not used. {reason}',
  'results.title': 'Imported results',
  'results.help':
    'Run the R results script on your data, then import the file it writes. Only counts are read.',
  'results.import': 'Import results',
  'results.reading': 'Reading the results file…',
  'results.refused': 'The results file was not imported. Nothing has changed.',
  'results.imported': 'Results imported.',
  'results.otherLanguage':
    'The script was made with the interface in {language}. The checks are the same.',
  'results.otherRevision':
    'The script was made at revision {saved}. The checks are the same as now.',
  'results.language.en': 'English',
  'results.language.fr': 'French',
  'results.outOfDate':
    'Out of date: these results are kept but must not be used.',
  'results.run':
    'Run on {time}: {rows} records, {columns} columns (R {r}, dplyr {dplyr}).',
  'results.unweighted': 'Unweighted counts.',
  'results.confidential':
    'These are exact counts, including small ones: treat them as confidential.',
  'results.check': 'Check',
  'results.status': 'Status',
  'results.eligible': 'Eligible',
  'results.flagged': 'Flagged',
  'results.notApplicable': 'Not applicable',
  'results.missingInformation': 'Missing information',
  'results.none': 'none',
  'results.measure.duplicate': 'Duplicate records',
  'results.measure.missing_identifier': 'Missing identifier',
  'results.status.flagged': 'Completed: records flagged',
  'results.status.zero': 'Completed: nothing flagged',
  'results.status.skipped': 'Not assessed',
  'results.status.failed': 'Failed',
  'results.status.unavailable': 'Not run',
  'results.reason.too_few_values': 'Too few values',
  'results.reason.no_spread': 'No spread in the values',
  'results.reason.no_eligible_record': 'No eligible record',
  'results.reason.no_rows': 'The dataset has no rows',
  'results.reason.variable_not_in_data': 'A variable is not in the dataset',
  'results.reason.declaration_failed': 'Missing codes could not be declared',
  'results.reason.type_mismatch': 'A column is not of the expected type',
  'results.reason.error': 'R stopped with an error',
  'results.reason.warning': 'R gave a warning',
  'results.reason.counts_inconsistent': 'The counts did not add up',
  'results.replace.title': 'Replace the stored results?',
  'results.replace.stored': 'Stored',
  'results.replace.new': 'New',
  'results.replace.runAt': 'Run on',
  'results.replace.rows': 'Records',
  'results.replace.rowsDiffer': 'The number of records differs.',
  'results.replace.namesDiffer':
    'The variable names of the two datasets differ.',
  'results.replace.keep': 'Keep the stored results',
  'results.replace.confirm': 'Replace results',
  'download.rScript': 'R script',
  'download.rScriptDescription': 'Script for R.',
  'download.pythonScript': 'Python script',
  'download.pythonScriptDescription': 'Script for Python.',
  'download.summaryReport': 'Plain-language summary report',
  'download.summaryReportDescription':
    'Plain-language documentation for reviewer sign-off and handover.',
  'download.script': '{language} script',

  'summary.defaultTitle': 'Cleaning Plan Summary',
  'summary.project': 'Project summary',
  'summary.country': 'Country or organisation',
  'summary.year': 'Survey year',
  'summary.notProvided': 'Not provided',
  'summary.importedVariables': 'Imported variables',
  'summary.selectedSteps': 'Selected cleaning steps',
  'summary.methodologyPreset': 'Methodology preset',
  'summary.presetSelected': 'Selected preset',
  'summary.presetReason': 'Why it was selected',
  'summary.presetIncluded': 'Rule families included by default',
  'summary.presetExcluded': 'Rule families excluded by default',
  'summary.presetReviewRequired':
    'User review is still required before running any generated syntax.',
  'summary.selectedRules': 'Selected rules',
  'summary.noRules': 'No rules selected yet.',
  'summary.cleaningSteps': 'Cleaning Plan steps',
  'summary.noSteps': 'No cleaning steps generated yet.',
  'summary.warnings': 'Warnings',
  'summary.noWarnings':
    'No warnings about the structure of the plan. No data was checked.',
  'summary.citations': 'Citations',
  'summary.noCitations': 'None',
  'summary.review': 'Generated syntax must be reviewed before production use.',

  'type.binary': 'binary',
  'type.continuous': 'continuous',
  'type.count': 'count',
  'type.date': 'date',
  'type.geographic_code': 'geographic code',
  'type.identifier': 'identifier',
  'type.nominal': 'nominal',
  'type.ordinal': 'ordinal',
  'type.string': 'string',
  'type.time': 'time',
  'type.weight': 'weight',

  'role.analysis': 'analysis',
  'role.identifier': 'identifier',
  'role.metadata': 'metadata',
  'role.psu': 'PSU',
  'role.stratum': 'stratum',
  'role.weight': 'weight',

  'action.delete': 'delete',
  'action.derive': 'derive',
  'action.flag': 'flag',
  'action.impute': 'impute',
  'action.no_action': 'no action',
  'action.set_missing': 'set missing',
  'action.winsorize': 'winsorize',

  'stepType.audit_log': 'audit log',
  'stepType.consistency_check': 'consistency check',
  'stepType.domain_check': 'domain check',
  'stepType.duplicate_id_check': 'duplicate identifier check',
  'stepType.missing_id_check': 'missing identifier check',
  'stepType.imputation': 'imputation',
  'stepType.import_declaration': 'import declaration',
  'stepType.missing_value_declaration': 'missing-value declaration',
  'stepType.missingness_diagnosis': 'missingness diagnosis',
  'stepType.outlier_flag': 'outlier flag',
  'stepType.range_check': 'range check',
  'stepType.skip_pattern_check': 'skip-pattern check',
  'stepType.structural_missing_check': 'structural missingness check',
  'stepType.summary_report': 'summary report',
  'stepType.variable_label': 'variable label',
  'stepType.value_label': 'value label',

  'ruleFamily.metadata_preservation': 'metadata preservation',
  'ruleFamily.variable_labelling': 'variable labels',
  'ruleFamily.value_labelling': 'value labels',
  'ruleFamily.missing_value_declaration': 'missing-value declarations',
  'ruleFamily.range_and_domain_checks': 'range and domain checks',
  'ruleFamily.structural_missingness_protection':
    'structural-missingness protection',
  'ruleFamily.skip_pattern_checks': 'skip-pattern checks',
  'ruleFamily.duplicate_identifier_checks': 'identifier and record-key checks',
  'ruleFamily.consistency_checks': 'consistency checks',
  'ruleFamily.outlier_detection': 'outlier flagging',
  'ruleFamily.outlier_treatment': 'outlier treatment',
  'ruleFamily.missingness_diagnosis': 'missingness diagnosis',
  'ruleFamily.imputation': 'imputation suggestions',
  'ruleFamily.audit_logging': 'audit logging',
  'ruleFamily.summary_reporting': 'summary reporting',

  'message.manual.nameRequired': 'The variable name is required.',
  'message.manual.invalidName':
    'Variable names should contain only letters, numbers and underscores, and should not start with a number.',
  'message.manual.duplicateName': 'This variable name is already used.',
  'message.manual.typeRequired': 'The variable type is required.',
  'message.manual.unsupportedType':
    'The selected variable type is not supported.',
  'message.manual.unsupportedRole':
    'The selected variable role is not supported.',
  'message.manual.invalidRange':
    'The minimum value cannot be greater than the maximum value.',
  'message.packageFallback':
    'Direct metadata extraction from this file was not possible. Export a metadata-only variable dictionary from SPSS or Stata to CSV/Excel, including variable names, labels, storage types, value labels, missing codes, valid ranges, and notes where available, then import that dictionary instead.',

  'decision.fromPreset.selected': 'Preset default: selected',
  'decision.fromPreset.deselected': 'Preset default: not selected',
  'decision.fromAnalyst.selected': 'Your decision: selected',
  'decision.fromAnalyst.deselected': 'Your decision: not selected',
  'decision.reset': 'Return to preset default',
  'decision.resetFor': 'Return to preset default: {rule} for {variable}',
  'notInEffect.title': 'Your decisions that are not in effect',
  'notInEffect.blockedHelp':
    'These decisions are kept. Each one takes effect again if the change that blocks it is reversed.',
  'notInEffect.removedHelp':
    'These decisions belonged to removed variables. They will not take effect again, even if you add a variable with the same name.',
  'notInEffect.removedReason': 'The variable was removed.',
  'table.variable': 'Variable',
  'table.rule': 'Rule',
  'table.decision': 'Your decision',
  'table.reason': 'Reason',
  'value.selected': 'selected',
  'value.deselected': 'not selected',
  'change.title': 'What your last change did',
  'change.dismiss': 'Dismiss this notice',
  'change.dismissShort': 'Dismiss',
  'change.lost': 'Rules no longer selected',
  'change.notInEffect': 'Your decisions that now have no effect',
  'change.removed': 'Your decisions set aside with removed variables',
  'change.notes': 'Checks that now need adaptation',
  'change.reason.not_preset_default':
    'The preset does not select this rule by default.',
  'change.reason.deselected': 'You deselected this rule.',
  'change.reason.variable_removed': 'The variable was removed.',
  'preview.title': 'Preview of the preset: {preset}',
  'preview.help':
    'Nothing has changed yet. The counts below assume that you keep your decisions.',
  'preview.gained': 'Rules added: {count}',
  'preview.lost': 'Rules removed: {count}',
  'preview.kept': 'Your decisions kept: {count}',
  'preview.notInEffect': 'Your decisions that do not apply: {count}',
  'preview.apply': 'Apply and keep my decisions',
  'preview.discard': 'Apply and discard my decisions ({count} will be lost)',
  'preview.cancel': 'Cancel, change nothing',
  'replace.title': 'Replace the current variables?',
  'replace.help': 'The new dictionary replaces your variables. You will lose:',
  'replace.decisions': 'Decisions on rules: {count}',
  'replace.manual': 'Variables added by hand: {count}',
  'replace.corrections': 'Variables with a corrected type or role: {count}',
  'replace.confirm': 'Replace and lose this work',
  'replace.cancel': 'Keep my current work',
  'import.keptWork':
    'No variables were found, so nothing was replaced. Your current work is unchanged.',
  'change.count.lost.one': '{count} rule no longer selected',
  'change.count.lost.many': '{count} rules no longer selected',
  'change.count.notInEffect.one': '{count} decision has no effect',
  'change.count.notInEffect.many': '{count} decisions have no effect',
  'change.count.removed.one': '{count} decision set aside',
  'change.count.removed.many': '{count} decisions set aside',
  'change.count.notes.one': '{count} check needs adaptation',
  'change.count.notes.many': '{count} checks need adaptation',
  'change.count.gained.one': '{count} rule newly selected',
  'change.count.gained.many': '{count} rules newly selected',
  'change.summary': 'Your last change: {counts}',
  'change.show': 'Show details',
  'change.hide': 'Hide details',
  'change.short.rule_excluded_by_user':
    'It is not selected in the current configuration.',
  'change.short.missing_required_metadata':
    '{variable} does not have the metadata this rule needs.',
  'change.short.variable_type_not_applicable':
    'It does not apply to the type of {variable}.',
  'change.short.variable_role_not_applicable':
    'It does not apply to the role of {variable}.',
  'change.short.specialist_mode_required': 'It needs specialist review mode.',
  'change.short.advanced_mode_required': 'It needs advanced mode.',
  'plan.structureOk': 'No errors',
  'plan.structureErrors': 'Errors to fix',
  'coverage.title': 'What the {language} script checks',
  'coverage.notRun': 'This app has not run the script and has read no data.',
  'coverage.total': 'Checks in the Cleaning Plan',
  'coverage.status': 'Status',
  'coverage.checks': 'Checks',
  'coverage.executable': 'With executable lines',
  'coverage.requires_adaptation': 'Requiring adaptation (not ready to run)',
  'coverage.unavailable': 'Unavailable in this language',
  'coverage.noChecks': 'The plan has no checks.',
  'coverage.reasons': 'Checks without executable lines, with reasons ({count})',
  'coverage.otherSteps': 'Other steps, not counted as checks ({count})',
  'coverage.other.rendered': 'Commands written',
  'coverage.other.example': 'Example to adapt',
  'coverage.other.comment_only': 'Comment only',
  'coverage.unusable':
    'The script will stop until these variables are renamed: {names}.',
  'coverage.noScript':
    'No script can be generated while the plan has errors, so there are no check counts.',
  'coverage.noLanguage':
    'No target language is selected, so there is no script and no check count.',
  'coverage.step': 'Step',
  'coverage.reason': 'Reason',
  'coverage.has': 'What the script has',
  'coverage.reason.unparsed':
    'The condition text is not a supported condition.',
  'coverage.reason.unknown_variable':
    '"{variable}" is not a variable of the plan.',
  'coverage.reason.type_mismatch':
    'The condition compares "{variable}" in a way that does not fit its type.',
  'coverage.reason.declared_missing_code':
    'The condition tests a declared missing code of "{variable}".',
  'coverage.reason.unsafe_text':
    'A quoted value compared with "{variable}" contains unsupported characters.',
  'coverage.reason.several_conditions':
    'The variable has several different conditions.',
  'coverage.reason.no_condition': 'No condition is given.',
  'coverage.reason.length_not_tested':
    'The text length of "{variable}" is not tested.',
  'coverage.reason.limits_not_numeric':
    'The limits of "{variable}" can only be tested on numbers.',
  'coverage.reason.unsupported_method': 'The outlier method is not supported.',
  'coverage.reason.no_limits': 'No minimum or maximum is given.',
  'coverage.reason.no_allowed_values': 'No allowed values are given.',
  'coverage.reason.no_identifier': 'No identifier variable is given.',
  'coverage.reason.outlier_type':
    'Outliers are only checked on continuous or count variables.',
  'coverage.reason.rename_first':
    'Rename the variable "{variable}" first: this software cannot hold the name.',
  'punctuation.colon': ':',
  'app.build': 'App build: {build}',
  'summary.build': 'App build: {build}',
  'coverage.reason.not_written':
    'No executable line was written for this check.',
  'verification.executed_by_tests':
    'Verification: generated checks are executed by this project’s tests on {version} (run of {date}). Your script has not been run.',
  'verification.pspp_only':
    'Verification: run in {version} only ({date}), which is not IBM SPSS. Not run in IBM SPSS.',
  'verification.checked_with_kit':
    'Verification: the project’s verification kit was run in {version} ({date}). Your script has not been run.',
  'verification.not_run':
    'Verification: not run. No generated syntax has been run in this software.',
  'summary.title': 'Cleaning plan · checks not run',
  'summary.notRun':
    'No data was read and no check has been run. This document lists what is proposed and chosen.',
  'summary.presetDefaults': 'Preset defaults',
  'summary.presetDefaultsHelp':
    'What the preset selects before any analyst decision.',
  'summary.analystDecisions': 'Analyst decisions',
  'summary.noDecisions': 'No analyst decision was recorded.',
  'summary.decisionsInEffect': 'Decisions in effect',
  'summary.finalSelection': 'Final selection',
  'summary.wholePlan': 'Whole plan',
  'summary.default.selected': 'default: selected',
  'summary.default.deselected': 'default: not selected',
  'summary.decision.selected': 'decision: selected',
  'summary.decision.deselected': 'decision: not selected',
  'summary.mark.default': 'default',
  'summary.mark.decision': 'decision',
  'summary.noneSelected': 'No rule selected.',
  'summary.coverage': 'Checks in each script (none has been run)',
  'project.refusal.too_large':
    'The file is larger than {limit} MB and was not opened.',
  'project.refusal.bad_encoding': 'The file is not UTF-8 text.',
  'project.refusal.not_json':
    'The file is not valid JSON. It may be damaged or incomplete.',
  'project.refusal.too_deep':
    'The file is nested more than {limit} levels deep.',
  'project.refusal.non_finite_number':
    'The file holds a number too large to be read.',
  'project.refusal.forbidden_key':
    'The file uses the reserved name "{key}" as a key.',
  'project.refusal.not_a_project':
    'This is neither a project file nor a Cleaning Plan.',
  'project.refusal.newer_version':
    'The file uses project schema version {saved}. This app reads up to version {known}: open it with a newer version of the app.',
  'project.refusal.unsupported_version':
    'Project schema version {saved} cannot be read.',
  'project.refusal.invalid_structure':
    'The content does not match the published schema at {path} (rule: {rule}).',
  'project.refusal.invalid_date': 'The file holds a date that does not exist.',
  'project.refusal.duplicate_id':
    'An internal variable ID, or a column of variable {id}, is given twice.',
  'project.refusal.inconsistent_ids':
    'The internal variable IDs of the file do not agree with each other.',
  'project.refusal.unreadable': 'The file could not be read.',
  'project.notice.app_build_differs':
    'The file was saved by app build {saved}. This is build {current}: plan and scripts may differ.',
  'project.notice.app_build_unknown':
    'The file does not say which app build saved it. This is build {current}: plan and scripts may differ.',
  'project.notice.rule_library_differs':
    'The file was saved with rule library {saved}. This app has {current}: check the selected rules.',
  'project.notice.unknown_rule_decision':
    'Decision "{decision}" for {variable} names the rule {ruleId}, which this app does not have. It is kept but has no effect.',
  'project.notice.converted_from_plan':
    'This is a Cleaning Plan, not a project file. A new project was made from what it records.',
  'project.notice.plan_preset_unknown':
    'The plan records no known methodology preset. {used} was used.',
  'project.notice.plan_targets_unknown':
    'Target languages are not recorded. All four were selected.',
  'project.notice.plan_language_unknown':
    'The language of the script comments is not recorded. The current language ({used}) is used.',
  'project.notice.plan_details_unknown':
    'Country or organisation and survey year are not recorded.',
  'project.notice.plan_decision_origin_unknown':
    'A plan does not say which selections were the analyst’s own, nor why a rule was left out. Every difference from the preset is recorded as a decision.',
  'project.notice.plan_import_warnings_unknown':
    'Import warnings are not recorded.',
  'project.notice.plan_imported_values_unknown':
    'The types and roles as first imported are not recorded, so earlier corrections are not counted.',
  'project.notice.plan_removed_variables_unknown':
    'Removed variables, and the decisions made on them, are not recorded.',
  'project.notice.plan_history_unknown': 'The review history is not recorded.',
  'project.notice.plan_assumptions_differ':
    'The assumptions written in the plan differ from those of the new plan, and were not kept.',
  'project.notice.plan_decision_inferred':
    'Recorded as a decision: {variable}, rule {ruleId}, {decision}.',
  'project.notice.plan_step_not_restored':
    'Step {stepId} of the plan was not restored.',
  'project.notice.plan_step_differs':
    'Step {stepId} was restored, but its settings differ from those in the plan.',
  'project.notice.record_key_needed':
    'Duplicate records are no longer checked on each identifier. Choose the record unit and the identifier key on the Variables step. No key was guessed.',
  'project.notice.duplicate_deselected_kept':
    'Your decision not to use the identifier rule on {variable} is kept: its blank values are not flagged. It does not control the duplicate check on the record key.',
  'project.notice.plan_record_unknown':
    'This plan holds no identifier key. Duplicate checks need the record unit and key: choose them on the Variables step. No key was guessed.',
  'project.notice.plan_deselected_rules_unknown':
    'Comparison rules that were not selected are not in a plan and are not restored.',
  'project.notice.plan_step_added':
    'Step {stepId} is in the new plan and not in the one opened.',
  'projectFile.title': 'Project',
  'projectFile.save': 'Save project',
  'projectFile.saveFile': 'Save project file',
  'projectFile.open': 'Open project',
  'projectFile.new': 'New project',
  'projectFile.file': 'Project file',
  'projectFile.outputs': 'Outputs',
  'projectFile.help':
    'The project file (.cleaning-project.json) reopens your work. The Cleaning Plan JSON is an output; it can be opened too, but holds less. It also holds the counts of results you imported: treat it as confidential.',
  'projectFile.revision': 'Revision {revision}',
  'projectFile.unsaved': 'Unsaved changes',
  'projectFile.untouched': 'Nothing to save yet',
  'projectFile.noChanges': 'No unsaved changes',
  'projectFile.savedRevision': 'Saved revision {revision}',
  'projectFile.reading': 'Reading the file…',
  'projectFile.prepared': 'File prepared: {filename}.',
  'projectFile.checkSaved':
    'Check that your browser saved it before you continue.',
  'projectFile.history': 'Review history ({count})',
  'projectFile.refused.open':
    'The file was not opened. Your current work is unchanged.',
  'projectFile.refused.save': 'The project file was not prepared.',
  'projectFile.dismissRefusal': 'Close this message',
  'projectFile.notices': 'About the opened file',
  'projectFile.group.notRestored': 'Could not be restored',
  'projectFile.group.versions': 'Different version',
  'projectFile.group.check': 'To check',
  'projectFile.dismissNotices': 'Dismiss these notes',
  'projectFile.replaceTitle': 'Replace the current project?',
  'projectFile.replaceHelp':
    'The current project has changes that are not saved. Continuing replaces it, and those changes are lost.',
  'projectFile.saveFirst': 'Save the current project first',
  'projectFile.replaceConfirm': 'Replace and lose this work',
  'projectFile.replaceSaved': 'Replace the current project',
  'history.source.demo': 'demo dictionary',
  'history.source.pasted': 'pasted CSV text',
  'autosave.title': 'Autosave',
  'autosave.idle': 'Autosave is on. There is nothing to keep yet.',
  'autosave.pending': 'Autosave: keeping your latest change…',
  'autosave.kept':
    'Autosave: kept in this browser at {time}. This is not a project file.',
  'autosave.off':
    'Autosave is off. Copies already stored stay until you delete them.',
  'autosave.deleted':
    'Stored data deleted. Autosave is off until you turn it on, start or open another project, or load the page again.',
  'autosave.full':
    'Autosave could not keep your work: browser storage is full. Save the project file.',
  'autosave.blocked':
    'Autosave could not keep your work: this browser blocks storage here (private window or site data turned off). Save the project file.',
  'autosave.failed':
    'Autosave could not keep your work: browser storage failed. Save the project file.',
  'autosave.refused': 'Autosave could not keep your work.',
  'autosave.deleting': 'Deleting stored data…',
  'autosave.delete_failed':
    'Stored data could not be deleted yet: it is still in this browser. Nothing more is stored. The app tries again the next time it is opened, or use “Delete stored data” again.',
  'autosave.delete_failed_unrecorded':
    'Stored data could not be deleted: it is still in this browser, and the request cannot be remembered. Use “Delete stored data” again before leaving.',
  'autosave.unkept':
    'This browser would not save that choice: it lasts until the page is closed.',
  'recovery.deleting': 'Deleting…',
  'recovery.deleteFailed':
    'This copy could not be deleted yet: it is still in this browser. Confirm again, or the app tries again the next time it is opened.',
  'autosave.turnOff': 'Turn autosave off',
  'autosave.turnOn': 'Turn autosave on',
  'stored.delete': 'Delete stored data',
  'stored.title': 'Delete stored data?',
  'stored.what':
    'Autosave keeps your project in this browser, on this device: the dictionary, your decisions and unfinished entries. Anyone using this account on this device can read it. Private windows discard it when closed. Pasted text is kept only when it reads as a dictionary. The counts of results you imported are kept too.',
  'stored.removes':
    'Deleting removes every stored copy, including those of other tabs. The project on screen stays until you close or reload the page.',
  'stored.stays':
    'Your language and autosave choices stay, as do the app files used offline and files you have downloaded.',
  'stored.confirm': 'Delete all stored copies',
  'recovery.title': 'Restore your work?',
  'recovery.help':
    'This browser holds work from an earlier visit. Nothing is restored until you choose. Starting afresh deletes nothing.',
  'recovery.restore': 'Restore',
  'recovery.download': 'Download a copy',
  'recovery.delete': 'Delete this copy',
  'recovery.confirmDelete': 'Confirm deletion',
  'recovery.afresh': 'Start afresh',
  'recovery.damaged': 'A stored copy could not be read.',
  'update.ready': 'A new version of the app is ready.',
  'update.elsewhere':
    'The app was updated in another tab. This tab keeps working; reload it when you are ready.',
  'update.now': 'Update now',
  'update.reload': 'Reload now',
  'update.later': 'Later',
  'update.unsafe':
    'Autosave does not hold all of your work, and reloading would lose it. Save the project file first. Unfinished entries are not part of the file.',
  'update.anyway': 'Reload and lose what is not held',
  'autosave.textNotKept':
    'The pasted text is not kept: it does not read as a dictionary.',
  'stored.limits':
    'When the app is loaded, copies older than {days} days are removed, and so are copies of closed tabs beyond the newest {copies}.',
  'stored.limitsAge':
    'When the app is loaded, copies older than {days} days are removed. This browser cannot tell which tabs are open, so copies are not limited in number.',
  'stored.removed.one':
    '{count} old stored copy was removed when the app loaded.',
  'stored.removed.many':
    '{count} old stored copies were removed when the app loaded.',
  'history.dropped': '{count} older entries were dropped.',
  'history.revision': 'revision {revision}',
  'history.metadata_imported':
    'Metadata imported from {source}: {count} variables.',
  'history.variable_corrected': 'Type or role of {variable} corrected.',
  'history.variable_added': 'Variable {variable} added.',
  'history.variable_edited': 'Variable {variable} edited.',
  'history.variable_removed': 'Variable {variable} removed.',
  'history.rule_selected': 'Rule {ruleId} selected for {variable}.',
  'history.rule_deselected': 'Rule {ruleId} deselected for {variable}.',
  'history.rule_decision_cleared':
    'Rule {ruleId} returned to the preset default for {variable}.',
  'history.decisions_discarded': '{count} decisions discarded.',
  'history.preset_changed': 'Methodology preset changed to {preset}.',
  'history.project_opened': 'Project file opened.',
  'history.project_saved': 'Project saved.',
  'history.plan_converted': 'Project made from a Cleaning Plan.',
  'summary.unknownRule': 'rule not in this version of the app',
  'record.title': 'Record unit and identifier key',
  'record.help':
    'Say what one record (one row) of your data is, and which variables identify it. Duplicate records are checked on this key only.',
  'record.unit': 'One record is',
  'record.unit.none': 'Not chosen',
  'record.unit.household': 'A household',
  'record.unit.person': 'A person',
  'record.unit.plot': 'A plot',
  'record.unit.other': 'Something else',
  'record.unitName': 'Name of the record unit',
  'record.addKey': 'Add a variable to the key',
  'record.addKey.choose': 'Choose a variable',
  'record.key': 'Identifier key',
  'record.key.none': 'No key chosen.',
  'record.removeKey': 'Remove {variable} from the key',
  'record.lost':
    'Removed from the key because the variable is gone: {variables}. A shortened key would give false duplicates, so no duplicate check is made. Add the variables of the key again, then confirm.',
  'record.confirm': 'The key shown is complete',
  'record.confirmNone': 'Continue without a key',
  'record.checkDuplicates': 'Check for duplicate records on this key',
  'record.duplicates.included':
    'Duplicate records are checked on the key shown.',
  'record.duplicates.no_key':
    'Duplicate records are not checked: no record key is chosen.',
  'record.duplicates.key_incomplete':
    'Duplicate records are not checked: the key is not complete until you confirm it.',
  'record.duplicates.deselected':
    'Duplicate records are not checked: you turned this check off.',
  'record.duplicates.not_in_preset':
    'Duplicate records are not checked: the methodology preset does not include duplicate checks.',
  'record.deselectedIdentifiers':
    'You turned the identifier rule off for {variables}. That decision is kept for their blank values; it does not control the duplicate check on the key.',
  'record.warning.weight':
    '{variable} is a weight. A weight rarely identifies a record.',
  'record.warning.missingCodes':
    '{variable} has declared missing codes. With the code declaration selected, a record with such a code has no complete key; without it the code counts as a value.',
  'ruleForm.title': 'Your comparison rules',
  'ruleForm.help':
    'Write the condition of a breach. A record is flagged when it is true. A rule only flags: it never changes or removes a value.',
  'ruleForm.none': 'No comparison rule yet.',
  'ruleForm.name': 'Rule name',
  'ruleForm.condition': 'A record is a breach when',
  'ruleForm.reason': 'Reason for the rule',
  'ruleForm.examples':
    'Use variable names, ==, !=, <, <=, >, >=, and, or, not, missing( ). Examples:',
  'ruleForm.runnable':
    'This condition can be run. A record is not assessed when a value the condition needs is missing.',
  'ruleForm.add': 'Add rule',
  'ruleForm.update': 'Save changes to the rule',
  'ruleForm.cancel': 'Cancel editing',
  'ruleForm.editRule': 'Edit the rule {name}',
  'ruleForm.removeRule': 'Remove the rule {name}',
  'ruleForm.selected': 'Selected',
  'ruleForm.deselected': 'Not selected: it is not in the scripts.',
  'ruleForm.notApplicable': 'Not applicable, so no record is checked.',
  'ruleForm.notAccepted': 'Not accepted as a check.',
  'ruleForm.name_required': 'Give the rule a name.',
  'ruleForm.reason_required': 'Give the reason for the rule.',
  'ruleForm.problem.unparsed':
    'This text cannot be run as a check. Write comparisons of variables, numbers or quoted text, joined by and, or, not. Arithmetic and words are not understood.',
  'ruleForm.problem.unknown_variable':
    'There is no variable named "{variable}". Names are case sensitive.',
  'ruleForm.problem.type_mismatch':
    '"{variable}" cannot be compared in this way. Compare numbers with numbers and text with quoted text; only equality applies to text; dates are not compared.',
  'ruleForm.problem.declared_missing_code':
    'This tests a declared missing code of "{variable}". Missing values are not assessed; use missing({variable}) to test for them.',
  'ruleForm.problem.unsafe_text':
    'The quoted text compared with "{variable}" has characters that cannot be written safely in a script.',
  'ruleForm.problem.variable_removed':
    'The variable "{variable}" was removed after the rule was saved. Edit the rule and save it again.',
  'ruleForm.problem.name_not_writable':
    'The new name of "{variable}" cannot be written in a condition. Rename the variable, or edit the rule.',
  'coverage.reason.variable_removed':
    'The variable "{variable}" was removed after the rule was saved.',
  'coverage.reason.name_not_writable':
    'The new name of "{variable}" cannot be written in a condition.',
  'coverage.duplicates.no_key':
    'Duplicate records are not checked: no record key is chosen.',
  'coverage.duplicates.key_incomplete':
    'Duplicate records are not checked: a variable of the record key was removed and the key is not confirmed.',
  'coverage.duplicates.deselected':
    'Duplicate records are not checked: you turned this check off.',
  'coverage.duplicates.not_in_preset':
    'Duplicate records are not checked: the methodology preset does not include duplicate checks.',
  'coverage.duplicates.no_step':
    'Duplicate records are not checked: the plan has no duplicate check.',
  'recordKey.rationale':
    'Each record must be unique on the record key. Records that share a key are flagged; none is removed.',
  'summary.record': 'Record unit and identifier key',
  'summary.unit': 'Record unit',
  'summary.key': 'Identifier key',
  'summary.notChosen': 'Not chosen',
  'summary.keyLost': 'Incomplete: {variables} removed and not confirmed',
  'summary.duplicateDecision.selected':
    'Duplicate check on the key (decision: selected)',
  'summary.duplicateDecision.deselected':
    'Duplicate check on the key (decision: not selected)',
  'summary.ownRules': 'Your comparison rules',
  'summary.ownRulesNone': 'No comparison rule was entered.',
  'summary.ruleCondition': 'Breach when',
  'summary.ruleReason': 'Reason',
  'preview.duplicates.included':
    'The duplicate check on the record key will be run.',
  'preview.duplicates.not_in_preset':
    'The duplicate check on the record key will not be run: this preset does not include it.',
  'preview.comparisonRules':
    'Your comparison rules are not changed by the preset: {count}.',
  'replace.recordKey':
    'The identifier key, which you will need to choose again',
  'replace.comparisonRules': 'Comparison rules you wrote: {count}',
  'change.lostKey': 'Key variables removed',
  'change.lostKeyHelp':
    '{variables}. Duplicate records are not checked until you confirm the key on the Variables step.',
  'change.rules': 'Your comparison rules that no longer apply',
  'change.count.lostKey.one': '{count} key variable removed',
  'change.count.lostKey.many': '{count} key variables removed',
  'change.count.rules.one': '{count} comparison rule no longer applies',
  'change.count.rules.many': '{count} comparison rules no longer apply',
  'history.record_unit_changed': 'Record unit changed.',
  'history.record_key_changed': 'Identifier key changed: {key}.',
  'history.record_key_confirmed': 'Identifier key confirmed: {key}.',
  'history.duplicate_check_selected': 'Duplicate check on the key selected.',
  'history.duplicate_check_deselected':
    'Duplicate check on the key deselected.',
  'history.duplicate_check_cleared':
    'Duplicate check on the key returned to the preset.',
  'history.consistency_rule_added': 'Comparison rule added: {rule}.',
  'history.consistency_rule_edited': 'Comparison rule edited: {rule}.',
  'history.consistency_rule_removed': 'Comparison rule removed: {rule}.',
  'history.consistency_rule_selected': 'Comparison rule selected: {rule}.',
  'history.consistency_rule_deselected': 'Comparison rule deselected: {rule}.',
}
