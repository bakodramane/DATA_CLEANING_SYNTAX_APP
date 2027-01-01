* Verification kit for IBM SPSS Statistics v18. Generated file: do not edit.
* See README.md. This syntax has not been run in IBM SPSS.
* Set the folder that holds this kit. It is the only path to set.
CD "C:\path\to\verification".
GET DATA /TYPE=TXT /FILE="verification.csv" /FIRSTCASE=2 /ARRANGEMENT=DELIMITED /DELIMITERS="," /QUALIFIER='"'
  /VARIABLES=hh_id F12.0 person_no F12.0 form_code A10 age F12.0 score F12.0 region F12.0 district A10 employed F12.0
  hours F12.0 pension F12.0 range_codes F12.0 recode_codes F12.0 household_monthly_income_amount F12.0 v19 F12.0 v20
  F12.0 quarterly_farm_sales_total_lcu F12.0 vconst F12.0.
EXECUTE.

* =============================================================================.
* Survey Microdata Cleaning Syntax.
* Generated target: SPSS v18 command syntax.
* Generation timestamp: 2027-01-01T00:00:00.000Z.
* Cleaning Plan: Synthetic execution test.
* Cleaning Plan ID: synthetic-execution-test-wizard-plan.
* Cleaning Plan version: 0.1.0.
* Version assumption: IBM SPSS Statistics v18 command syntax.
* Assumptions:.
* - This plan was generated from imported metadata and selected rule-library recommendations.
* - Methodology preset: basic_validation.
* - Generated syntax should be reviewed before production use.
* - The application proposes checks and syntax only; it does not execute cleaning.
* WARNING: Review this generated syntax before production use.
* No records are deleted and source variables are not overwritten by validation checks.
* =============================================================================.

* Flag values: 1 = breach, 0 = pass, missing = the record cannot be assessed.
* Count breaches with = 1. The denominator is the records whose flag is not missing.
* Missingness indicators and missing-identifier flags are always 1 or 0.
* Skip and structural checks do not test whether a value is blank although required.

* Output names created by this script (name: step; source variables):.
* - flag_age_range: age; age.
* - flag_score_range: score; score.
* - flag_region_domain: domains; region.
* - flag_district_domain: domains; district.
* - flag_hours_skip_pattern: hours; hours.
* - flag_pension_structural_missing: pension; pension.
* - flag_compound_consistency: compound; hh_id, person_no, form_code, age, score, region, district, employed, hours,.
* pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu,.
* vconst.
* - flag_blank_consistency: blank; hh_id, person_no, form_code, age, score, region, district, employed, hours,.
* pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu,.
* vconst.
* - flag_negated_consistency: negated; hh_id, person_no, form_code, age, score, region, district, employed, hours,.
* pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu,.
* vconst.
* - flag_pair_duplicate_id: pair; hh_id, person_no.
* - flag_pair_duplicate_id_first: pair; hh_id, person_no.
* - flag_pair_duplicate_id_last: pair; hh_id, person_no.
* - flag_pair_missing_id: pair; hh_id, person_no.
* - flag_house_duplicate_id: house; hh_id.
* - flag_house_duplicate_id_first: house; hh_id.
* - flag_house_duplicate_id_last: house; hh_id.
* - flag_house_missing_id: house; hh_id.
* - flag_form_duplicate_id: form; form_code.
* - flag_form_duplicate_id_first: form; form_code.
* - flag_form_duplicate_id_last: form; form_code.
* - flag_form_missing_id: form; form_code.
* - flag_range_codes_range: codes; range_codes.
* - flag_recode_codes_range: codes; recode_codes.
* - flag_household_monthly_inc_range: income; household_monthly_income_amount.
* - v19_q1: tukey; v19.
* - v19_q3: tukey; v19.
* - v19_iqr: tukey; v19.
* - v19_lower_tukey: tukey; v19.
* - v19_upper_tukey: tukey; v19.
* - v19_values: tukey; v19.
* - v19_n_valid: tukey; v19.
* - v19_tukey_ok: tukey; v19.
* - flag_v19_outlier_tukey: tukey; v19.
* - v20_q1: tukey; v20.
* - v20_q3: tukey; v20.
* - v20_iqr: tukey; v20.
* - v20_lower_tukey: tukey; v20.
* - v20_upper_tukey: tukey; v20.
* - v20_values: tukey; v20.
* - v20_n_valid: tukey; v20.
* - v20_tukey_ok: tukey; v20.
* - flag_v20_outlier_tukey: tukey; v20.
* - quarterly_farm_sales_total_lc_q1: tukey; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_lc_q3: tukey; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_l_iqr: tukey; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_lc_lo: tukey; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_lc_up: tukey; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_l_val: tukey; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_lcu_n: tukey; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_l_tok: tukey; quarterly_farm_sales_total_lcu.
* - flag_quarterly_farm_sales_tukey: tukey; quarterly_farm_sales_total_lcu.
* - vconst_q1: tukey; vconst.
* - vconst_q3: tukey; vconst.
* - vconst_iqr: tukey; vconst.
* - vconst_lower_tukey: tukey; vconst.
* - vconst_upper_tukey: tukey; vconst.
* - vconst_values: tukey; vconst.
* - vconst_n_valid: tukey; vconst.
* - vconst_tukey_ok: tukey; vconst.
* - flag_vconst_outlier_tukey: tukey; vconst.
* - v19_median: mad; v19.
* - v19_mad: mad; v19.
* - v19_values_2: mad; v19.
* - v19_n_valid_2: mad; v19.
* - v19_mad_ok: mad; v19.
* - absdev_v19: mad; v19.
* - flag_v19_outlier_mad: mad; v19.
* - v20_median: mad; v20.
* - v20_mad: mad; v20.
* - v20_values_2: mad; v20.
* - v20_n_valid_2: mad; v20.
* - v20_mad_ok: mad; v20.
* - absdev_v20: mad; v20.
* - flag_v20_outlier_mad: mad; v20.
* - quarterly_farm_sales_total_l_med: mad; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_l_mad: mad; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_val_2: mad; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_l_n_2: mad; quarterly_farm_sales_total_lcu.
* - quarterly_farm_sales_total_l_mok: mad; quarterly_farm_sales_total_lcu.
* - absdev_quarterly_farm_sales_tot: mad; quarterly_farm_sales_total_lcu.
* - flag_quarterly_farm_sales_to_mad: mad; quarterly_farm_sales_total_lcu.
* - vconst_median: mad; vconst.
* - vconst_mad: mad; vconst.
* - vconst_values_2: mad; vconst.
* - vconst_n_valid_2: mad; vconst.
* - vconst_mad_ok: mad; vconst.
* - absdev_vconst: mad; vconst.
* - flag_vconst_outlier_mad: mad; vconst.
* - missing_form_code: indicators; form_code.
* - missing_district: indicators; district.
* - missing_hours: indicators; hours.
* - missing_age: indicators; age.
* - row_order: temporary object.
* - work_group: temporary object.
* - work_valid: temporary object.
* - work_position: temporary object.
* - work_low: temporary object.
* - work_high: temporary object.
* - work_low_all: temporary object.
* - work_high_all: temporary object.
* Columns in your data that are not in the dictionary cannot be checked for name clashes.

* -----------------------------------------------------------------------------.
* Step ID: step_hh_id_preserve_variable_label.
* Step type: variable_label.
* Variables: hh_id.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS hh_id "Household".

* -----------------------------------------------------------------------------.
* Step ID: step_person_no_preserve_variable_label.
* Step type: variable_label.
* Variables: person_no.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS person_no "Person".

* -----------------------------------------------------------------------------.
* Step ID: step_form_code_preserve_variable_label.
* Step type: variable_label.
* Variables: form_code.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS form_code "Form code".

* -----------------------------------------------------------------------------.
* Step ID: step_age_preserve_variable_label.
* Step type: variable_label.
* Variables: age.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS age "Age".

* -----------------------------------------------------------------------------.
* Step ID: step_score_preserve_variable_label.
* Step type: variable_label.
* Variables: score.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS score "Score".

* -----------------------------------------------------------------------------.
* Step ID: step_region_preserve_variable_label.
* Step type: variable_label.
* Variables: region.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS region "Region".

* -----------------------------------------------------------------------------.
* Step ID: step_region_preserve_value_labels.
* Step type: value_label.
* Variables: region.
* Rationale: Value labels document the meaning of categorical survey codes and reduce interpretation errors.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VALUE LABELS region
  1 "North"
  2 "Centre"
  3 "South"
.

* -----------------------------------------------------------------------------.
* Step ID: step_district_preserve_variable_label.
* Step type: variable_label.
* Variables: district.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS district "District".

* -----------------------------------------------------------------------------.
* Step ID: step_district_preserve_value_labels.
* Step type: value_label.
* Variables: district.
* Rationale: Value labels document the meaning of categorical survey codes and reduce interpretation errors.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VALUE LABELS district
  "D01" "D01"
  "D02" "D02"
  "D03" "D03"
  "D04" "D04"
  "D05" "D05"
  "D06" "D06"
  "D07" "D07"
  "D08" "D08"
  "D09" "D09"
  "D10" "D10"
  "D11" "D11"
  "D12" "D12"
.

* -----------------------------------------------------------------------------.
* Step ID: step_employed_preserve_variable_label.
* Step type: variable_label.
* Variables: employed.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS employed "Employed".

* -----------------------------------------------------------------------------.
* Step ID: step_employed_preserve_value_labels.
* Step type: value_label.
* Variables: employed.
* Rationale: Value labels document the meaning of categorical survey codes and reduce interpretation errors.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VALUE LABELS employed
  1 "Yes"
  2 "No"
.

* -----------------------------------------------------------------------------.
* Step ID: step_hours_preserve_variable_label.
* Step type: variable_label.
* Variables: hours.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS hours "Hours".

* -----------------------------------------------------------------------------.
* Step ID: step_pension_preserve_variable_label.
* Step type: variable_label.
* Variables: pension.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS pension "Pension".

* -----------------------------------------------------------------------------.
* Step ID: step_range_codes_preserve_variable_label.
* Step type: variable_label.
* Variables: range_codes.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS range_codes "Five codes".

* -----------------------------------------------------------------------------.
* Step ID: step_recode_codes_preserve_variable_label.
* Step type: variable_label.
* Variables: recode_codes.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS recode_codes "Four codes".

* -----------------------------------------------------------------------------.
* Step ID: step_household_monthly_income_amount_preserve_variable_label.
* Step type: variable_label.
* Variables: household_monthly_income_amount.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS household_monthly_income_amount "Income".

* -----------------------------------------------------------------------------.
* Step ID: step_v19_preserve_variable_label.
* Step type: variable_label.
* Variables: v19.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS v19 "Nineteen values".

* -----------------------------------------------------------------------------.
* Step ID: step_v20_preserve_variable_label.
* Step type: variable_label.
* Variables: v20.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS v20 "Twenty values".

* -----------------------------------------------------------------------------.
* Step ID: step_quarterly_farm_sales_total_lcu_preserve_variable_label.
* Step type: variable_label.
* Variables: quarterly_farm_sales_total_lcu.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS quarterly_farm_sales_total_lcu "Thirty values".

* -----------------------------------------------------------------------------.
* Step ID: step_vconst_preserve_variable_label.
* Step type: variable_label.
* Variables: vconst.
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
VARIABLE LABELS vconst "No spread".

* -----------------------------------------------------------------------------.
* Step ID: step_form_code_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: form_code.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for form_code: "NK".
* SPSS user-missing declarations preserve original values; no source variable is overwritten.
MISSING VALUES form_code ("NK").

* -----------------------------------------------------------------------------.
* Step ID: step_age_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: age.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for age: 999.
* SPSS user-missing declarations preserve original values; no source variable is overwritten.
MISSING VALUES age (999).

* -----------------------------------------------------------------------------.
* Step ID: step_region_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: region.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for region: 9.
* SPSS user-missing declarations preserve original values; no source variable is overwritten.
MISSING VALUES region (9).

* -----------------------------------------------------------------------------.
* Step ID: step_district_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: district.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for district: "NK".
* SPSS user-missing declarations preserve original values; no source variable is overwritten.
MISSING VALUES district ("NK").

* -----------------------------------------------------------------------------.
* Step ID: step_employed_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: employed.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for employed: 9.
* SPSS user-missing declarations preserve original values; no source variable is overwritten.
MISSING VALUES employed (9).

* -----------------------------------------------------------------------------.
* Step ID: step_hours_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: hours.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for hours: -7.
* SPSS user-missing declarations preserve original values; no source variable is overwritten.
MISSING VALUES hours (-7).

* -----------------------------------------------------------------------------.
* Step ID: step_range_codes_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: range_codes.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for range_codes: 95, 96, 97, 98, 99.
* SPSS user-missing declarations preserve original values; no source variable is overwritten.
MISSING VALUES range_codes (95 THRU 99).

* -----------------------------------------------------------------------------.
* Step ID: step_recode_codes_declare_missing_codes.
* Step type: missing_value_declaration.
* Variables: recode_codes.
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid.
* data.
* Citation: DE_WAAL_2011, IHSN_DDI.
* Review requirement: Requires user review.
* -----------------------------------------------------------------------------.
* Declared missing codes for recode_codes: -9, -7, 555, 999.
* SPSS cannot declare these codes for recode_codes (-9, -7, 555, 999). They are recoded to SYSMIS in the working file,.
* so the reason for missingness is lost.
RECODE recode_codes (-9, -7, 555, 999=SYSMIS).
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: age.
* Step type: range_check.
* Variables: age.
* Rationale: Verification check age.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
NUMERIC flag_age_range (F1.0).
COMPUTE flag_age_range = 0.
IF (MISSING(age)) flag_age_range = $SYSMIS.
IF ((NOT MISSING(age)) AND ((age < 0) OR (age > 120))) flag_age_range = 1.
VARIABLE LABELS flag_age_range "Flag: age outside expected range".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: score.
* Step type: range_check.
* Variables: score.
* Rationale: Verification check score.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
NUMERIC flag_score_range (F1.0).
COMPUTE flag_score_range = 0.
IF (MISSING(score)) flag_score_range = $SYSMIS.
IF ((NOT MISSING(score)) AND (score < 0)) flag_score_range = 1.
VARIABLE LABELS flag_score_range "Flag: score outside expected range".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: domains.
* Step type: domain_check.
* Variables: region, district.
* Rationale: Verification check domains.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
NUMERIC flag_region_domain (F1.0).
COMPUTE flag_region_domain = 0.
IF (MISSING(region)) flag_region_domain = $SYSMIS.
IF ((NOT MISSING(region)) AND (NOT ANY(region, 1, 2, 3, 9))) flag_region_domain = 1.
VARIABLE LABELS flag_region_domain "Flag: region outside allowed domain".
EXECUTE.
NUMERIC flag_district_domain (F1.0).
COMPUTE flag_district_domain = 0.
IF ((RTRIM(district) = "" OR district = "NK")) flag_district_domain = $SYSMIS.
IF ((NOT (RTRIM(district) = "" OR district = "NK")) AND (NOT ANY(district, "D01", "D02", "D03", "D04", "D05", "D06",
  "D07", "D08", "D09", "D10", "D11", "D12", "NK"))) flag_district_domain = 1.
VARIABLE LABELS flag_district_domain "Flag: district outside allowed domain".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: hours.
* Step type: skip_pattern_check.
* Variables: hours, employed.
* Rationale: Verification check hours.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS skip-pattern checks use simple applicability conditions and only flag possible routing violations.
* Applicable when: employed == 1.
NUMERIC flag_hours_skip_pattern (F1.0).
COMPUTE flag_hours_skip_pattern = 0.
IF (MISSING(employed)) flag_hours_skip_pattern = $SYSMIS.
IF ((NOT MISSING(hours)) AND ((NOT MISSING(employed)) AND (employed <> 1))) flag_hours_skip_pattern = 1.
VARIABLE LABELS flag_hours_skip_pattern "Flag: hours present outside skip pattern".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: pension.
* Step type: structural_missing_check.
* Variables: pension, employed.
* Rationale: Verification check pension.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS structural-missing checks are rendered as review flags only; values are not recoded or imputed.
* Structural-missing condition: employed == 1.
NUMERIC flag_pension_structural_missing (F1.0).
COMPUTE flag_pension_structural_missing = 0.
IF (MISSING(employed)) flag_pension_structural_missing = $SYSMIS.
IF ((NOT MISSING(pension)) AND ((NOT MISSING(employed)) AND (employed = 1))) flag_pension_structural_missing = 1.
VARIABLE LABELS flag_pension_structural_missing "Flag: pension present when structurally missing".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: compound.
* Step type: consistency_check.
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes,.
* recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst.
* Rationale: Verification check compound.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* Flag condition: age < 15 and (employed == 1 or hours > 0).
NUMERIC flag_compound_consistency (F1.0).
COMPUTE flag_compound_consistency = 0.
IF ((MISSING(age)) OR (MISSING(employed)) OR (MISSING(hours))) flag_compound_consistency = $SYSMIS.
IF (((NOT MISSING(age)) AND (age < 15)) AND (((NOT MISSING(employed)) AND (employed = 1)) OR ((NOT MISSING(hours)) AND
  (hours > 0)))) flag_compound_consistency = 1.
VARIABLE LABELS flag_compound_consistency "Flag: consistency review for compound".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: blank.
* Step type: consistency_check.
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes,.
* recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst.
* Rationale: Verification check blank.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* Flag condition: hours missing and employed == 1.
NUMERIC flag_blank_consistency (F1.0).
COMPUTE flag_blank_consistency = 0.
IF (MISSING(employed)) flag_blank_consistency = $SYSMIS.
IF ((MISSING(hours)) AND ((NOT MISSING(employed)) AND (employed = 1))) flag_blank_consistency = 1.
VARIABLE LABELS flag_blank_consistency "Flag: consistency review for blank".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: negated.
* Step type: consistency_check.
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes,.
* recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst.
* Rationale: Verification check negated.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* Flag condition: not (age >= 15 or score > 50) and region in (1, 2).
NUMERIC flag_negated_consistency (F1.0).
COMPUTE flag_negated_consistency = 0.
IF ((MISSING(age)) OR (MISSING(score)) OR (MISSING(region))) flag_negated_consistency = $SYSMIS.
IF ((((NOT MISSING(age)) AND (age < 15)) AND ((NOT MISSING(score)) AND (score <= 50))) AND ((NOT MISSING(region)) AND
  ((region = 1) OR (region = 2)))) flag_negated_consistency = 1.
VARIABLE LABELS flag_negated_consistency "Flag: consistency review for negated".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: note.
* Step type: consistency_check.
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes,.
* recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst.
* Rationale: Verification check note.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* WARNING: Condition of step "note" requires adaptation: the text is not a supported condition. No check was generated.
* Condition text, not executed: Ask if respondent is employed.

* -----------------------------------------------------------------------------.
* Step ID: pair.
* Step type: duplicate_id_check.
* Variables: hh_id, person_no.
* Rationale: Verification check pair.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* Duplicate identifier checks sort cases to tag duplicates; no records are deleted.
COMPUTE row_order = $CASENUM.
NUMERIC flag_pair_missing_id (F1.0).
COMPUTE flag_pair_missing_id = 0.
IF ((MISSING(hh_id)) OR (MISSING(person_no))) flag_pair_missing_id = 1.
VARIABLE LABELS flag_pair_missing_id "Flag: blank identifier in hh_id person_no".
EXECUTE.
SORT CASES BY hh_id person_no.
MATCH FILES FILE=* /BY hh_id person_no /FIRST=flag_pair_duplicate_id_first /LAST=flag_pair_duplicate_id_last.
NUMERIC flag_pair_duplicate_id (F1.0).
COMPUTE flag_pair_duplicate_id = (flag_pair_duplicate_id_first = 0 OR flag_pair_duplicate_id_last = 0).
IF (flag_pair_missing_id = 1) flag_pair_duplicate_id = $SYSMIS.
VARIABLE LABELS flag_pair_duplicate_id "Flag: duplicate identifier for hh_id person_no".
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order flag_pair_duplicate_id_first flag_pair_duplicate_id_last.

* -----------------------------------------------------------------------------.
* Step ID: house.
* Step type: duplicate_id_check.
* Variables: hh_id.
* Rationale: Verification check house.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* Duplicate identifier checks sort cases to tag duplicates; no records are deleted.
COMPUTE row_order = $CASENUM.
NUMERIC flag_house_missing_id (F1.0).
COMPUTE flag_house_missing_id = 0.
IF (MISSING(hh_id)) flag_house_missing_id = 1.
VARIABLE LABELS flag_house_missing_id "Flag: blank identifier in hh_id".
EXECUTE.
SORT CASES BY hh_id.
MATCH FILES FILE=* /BY hh_id /FIRST=flag_house_duplicate_id_first /LAST=flag_house_duplicate_id_last.
NUMERIC flag_house_duplicate_id (F1.0).
COMPUTE flag_house_duplicate_id = (flag_house_duplicate_id_first = 0 OR flag_house_duplicate_id_last = 0).
IF (flag_house_missing_id = 1) flag_house_duplicate_id = $SYSMIS.
VARIABLE LABELS flag_house_duplicate_id "Flag: duplicate identifier for hh_id".
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order flag_house_duplicate_id_first flag_house_duplicate_id_last.

* -----------------------------------------------------------------------------.
* Step ID: form.
* Step type: duplicate_id_check.
* Variables: form_code.
* Rationale: Verification check form.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* Duplicate identifier checks sort cases to tag duplicates; no records are deleted.
COMPUTE row_order = $CASENUM.
NUMERIC flag_form_missing_id (F1.0).
COMPUTE flag_form_missing_id = 0.
IF ((RTRIM(form_code) = "" OR form_code = "NK")) flag_form_missing_id = 1.
VARIABLE LABELS flag_form_missing_id "Flag: blank identifier in form_code".
EXECUTE.
SORT CASES BY form_code.
MATCH FILES FILE=* /BY form_code /FIRST=flag_form_duplicate_id_first /LAST=flag_form_duplicate_id_last.
NUMERIC flag_form_duplicate_id (F1.0).
COMPUTE flag_form_duplicate_id = (flag_form_duplicate_id_first = 0 OR flag_form_duplicate_id_last = 0).
IF (flag_form_missing_id = 1) flag_form_duplicate_id = $SYSMIS.
VARIABLE LABELS flag_form_duplicate_id "Flag: duplicate identifier for form_code".
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order flag_form_duplicate_id_first flag_form_duplicate_id_last.

* -----------------------------------------------------------------------------.
* Step ID: codes.
* Step type: range_check.
* Variables: range_codes, recode_codes.
* Rationale: Verification check codes.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
NUMERIC flag_range_codes_range (F1.0).
COMPUTE flag_range_codes_range = 0.
IF (MISSING(range_codes)) flag_range_codes_range = $SYSMIS.
IF ((NOT MISSING(range_codes)) AND ((range_codes < 0) OR (range_codes > 90))) flag_range_codes_range = 1.
VARIABLE LABELS flag_range_codes_range "Flag: range_codes outside expected range".
EXECUTE.
NUMERIC flag_recode_codes_range (F1.0).
COMPUTE flag_recode_codes_range = 0.
IF (MISSING(recode_codes)) flag_recode_codes_range = $SYSMIS.
IF ((NOT MISSING(recode_codes)) AND ((recode_codes < 0) OR (recode_codes > 100))) flag_recode_codes_range = 1.
VARIABLE LABELS flag_recode_codes_range "Flag: recode_codes outside expected range".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: income.
* Step type: range_check.
* Variables: household_monthly_income_amount.
* Rationale: Verification check income.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
NUMERIC flag_household_monthly_inc_range (F1.0).
COMPUTE flag_household_monthly_inc_range = 0.
IF (MISSING(household_monthly_income_amount)) flag_household_monthly_inc_range = $SYSMIS.
IF ((NOT MISSING(household_monthly_income_amount)) AND ((household_monthly_income_amount < 0) OR
  (household_monthly_income_amount > 1000))) flag_household_monthly_inc_range = 1.
VARIABLE LABELS flag_household_monthly_inc_range "Flag: household_monthly_income_amount outside expected range".
EXECUTE.

* -----------------------------------------------------------------------------.
* Step ID: tukey.
* Step type: outlier_flag.
* Variables: v19, v20, quarterly_farm_sales_total_lcu, vconst.
* Rationale: Verification check tukey.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS v18 tukey outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of v19 need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE v19_values = v19.
COMPUTE work_valid = NOT MISSING(v19_values).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /v19_n_valid=NU(v19_values).
SORT CASES BY work_valid (D) v19_values (A).
EXECUTE.
COMPUTE work_position = (v19_n_valid - 1) * 0.25 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = v19_values.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v19_n_valid)) work_high = v19_values.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v19_q1 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE work_position = (v19_n_valid - 1) * 0.75 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = v19_values.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v19_n_valid)) work_high = v19_values.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v19_q3 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE v19_iqr = v19_q3 - v19_q1.
COMPUTE v19_lower_tukey = v19_q1 - 1.5 * v19_iqr.
COMPUTE v19_upper_tukey = v19_q3 + 1.5 * v19_iqr.
COMPUTE v19_tukey_ok = 0.
IF (v19_n_valid >= 20 AND v19_iqr > 0) v19_tukey_ok = 1.
NUMERIC flag_v19_outlier_tukey (F1.0).
COMPUTE flag_v19_outlier_tukey = 0.
IF ((v19_tukey_ok = 0) OR (MISSING(v19))) flag_v19_outlier_tukey = $SYSMIS.
IF ((v19_tukey_ok = 1) AND (NOT MISSING(v19)) AND (v19 < v19_lower_tukey OR v19 > v19_upper_tukey))
  flag_v19_outlier_tukey = 1.
VARIABLE LABELS flag_v19_outlier_tukey "Flag: v19 possible Tukey outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND v19_tukey_ok = 0).
  PRINT /"Outliers of v19 not assessed: fewer than 20 valid values or zero spread. The "
  /"flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid v19_values v19_n_valid v19_tukey_ok v19_q1 v19_q3 v19_iqr
  v19_lower_tukey v19_upper_tukey.
* WARNING: SPSS v18 tukey outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of v20 need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE v20_values = v20.
COMPUTE work_valid = NOT MISSING(v20_values).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /v20_n_valid=NU(v20_values).
SORT CASES BY work_valid (D) v20_values (A).
EXECUTE.
COMPUTE work_position = (v20_n_valid - 1) * 0.25 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = v20_values.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v20_n_valid)) work_high = v20_values.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v20_q1 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE work_position = (v20_n_valid - 1) * 0.75 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = v20_values.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v20_n_valid)) work_high = v20_values.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v20_q3 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE v20_iqr = v20_q3 - v20_q1.
COMPUTE v20_lower_tukey = v20_q1 - 1.5 * v20_iqr.
COMPUTE v20_upper_tukey = v20_q3 + 1.5 * v20_iqr.
COMPUTE v20_tukey_ok = 0.
IF (v20_n_valid >= 20 AND v20_iqr > 0) v20_tukey_ok = 1.
NUMERIC flag_v20_outlier_tukey (F1.0).
COMPUTE flag_v20_outlier_tukey = 0.
IF ((v20_tukey_ok = 0) OR (MISSING(v20))) flag_v20_outlier_tukey = $SYSMIS.
IF ((v20_tukey_ok = 1) AND (NOT MISSING(v20)) AND (v20 < v20_lower_tukey OR v20 > v20_upper_tukey))
  flag_v20_outlier_tukey = 1.
VARIABLE LABELS flag_v20_outlier_tukey "Flag: v20 possible Tukey outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND v20_tukey_ok = 0).
  PRINT /"Outliers of v20 not assessed: fewer than 20 valid values or zero spread. The "
  /"flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid v20_values v20_n_valid v20_tukey_ok v20_q1 v20_q3 v20_iqr
  v20_lower_tukey v20_upper_tukey.
* WARNING: SPSS v18 tukey outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of quarterly_farm_sales_total_lcu need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE quarterly_farm_sales_total_l_val = quarterly_farm_sales_total_lcu.
COMPUTE work_valid = NOT MISSING(quarterly_farm_sales_total_l_val).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group
  /quarterly_farm_sales_total_lcu_n=NU(quarterly_farm_sales_total_l_val).
SORT CASES BY work_valid (D) quarterly_farm_sales_total_l_val (A).
EXECUTE.
COMPUTE work_position = (quarterly_farm_sales_total_lcu_n - 1) * 0.25 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = quarterly_farm_sales_total_l_val.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, quarterly_farm_sales_total_lcu_n)) work_high =
  quarterly_farm_sales_total_l_val.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE quarterly_farm_sales_total_lc_q1 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all -
  work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE work_position = (quarterly_farm_sales_total_lcu_n - 1) * 0.75 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = quarterly_farm_sales_total_l_val.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, quarterly_farm_sales_total_lcu_n)) work_high =
  quarterly_farm_sales_total_l_val.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE quarterly_farm_sales_total_lc_q3 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all -
  work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE quarterly_farm_sales_total_l_iqr = quarterly_farm_sales_total_lc_q3 - quarterly_farm_sales_total_lc_q1.
COMPUTE quarterly_farm_sales_total_lc_lo = quarterly_farm_sales_total_lc_q1 - 1.5 * quarterly_farm_sales_total_l_iqr.
COMPUTE quarterly_farm_sales_total_lc_up = quarterly_farm_sales_total_lc_q3 + 1.5 * quarterly_farm_sales_total_l_iqr.
COMPUTE quarterly_farm_sales_total_l_tok = 0.
IF (quarterly_farm_sales_total_lcu_n >= 20 AND quarterly_farm_sales_total_l_iqr > 0) quarterly_farm_sales_total_l_tok =
  1.
NUMERIC flag_quarterly_farm_sales_tukey (F1.0).
COMPUTE flag_quarterly_farm_sales_tukey = 0.
IF ((quarterly_farm_sales_total_l_tok = 0) OR (MISSING(quarterly_farm_sales_total_lcu))) flag_quarterly_farm_sales_tukey
  = $SYSMIS.
IF ((quarterly_farm_sales_total_l_tok = 1) AND (NOT MISSING(quarterly_farm_sales_total_lcu)) AND
  (quarterly_farm_sales_total_lcu < quarterly_farm_sales_total_lc_lo OR quarterly_farm_sales_total_lcu >
  quarterly_farm_sales_total_lc_up)) flag_quarterly_farm_sales_tukey = 1.
VARIABLE LABELS flag_quarterly_farm_sales_tukey "Flag: quarterly_farm_sales_total_lcu possible Tukey outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND quarterly_farm_sales_total_l_tok = 0).
  PRINT /"Outliers of quarterly_farm_sales_total_lcu not assessed: fewer than 20 valid "
  /"values or zero spread. The flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid quarterly_farm_sales_total_l_val quarterly_farm_sales_total_lcu_n
  quarterly_farm_sales_total_l_tok quarterly_farm_sales_total_lc_q1 quarterly_farm_sales_total_lc_q3
  quarterly_farm_sales_total_l_iqr quarterly_farm_sales_total_lc_lo quarterly_farm_sales_total_lc_up.
* WARNING: SPSS v18 tukey outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of vconst need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE vconst_values = vconst.
COMPUTE work_valid = NOT MISSING(vconst_values).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /vconst_n_valid=NU(vconst_values).
SORT CASES BY work_valid (D) vconst_values (A).
EXECUTE.
COMPUTE work_position = (vconst_n_valid - 1) * 0.25 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = vconst_values.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, vconst_n_valid)) work_high = vconst_values.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE vconst_q1 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE work_position = (vconst_n_valid - 1) * 0.75 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = vconst_values.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, vconst_n_valid)) work_high = vconst_values.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE vconst_q3 = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE vconst_iqr = vconst_q3 - vconst_q1.
COMPUTE vconst_lower_tukey = vconst_q1 - 1.5 * vconst_iqr.
COMPUTE vconst_upper_tukey = vconst_q3 + 1.5 * vconst_iqr.
COMPUTE vconst_tukey_ok = 0.
IF (vconst_n_valid >= 20 AND vconst_iqr > 0) vconst_tukey_ok = 1.
NUMERIC flag_vconst_outlier_tukey (F1.0).
COMPUTE flag_vconst_outlier_tukey = 0.
IF ((vconst_tukey_ok = 0) OR (MISSING(vconst))) flag_vconst_outlier_tukey = $SYSMIS.
IF ((vconst_tukey_ok = 1) AND (NOT MISSING(vconst)) AND (vconst < vconst_lower_tukey OR vconst > vconst_upper_tukey))
  flag_vconst_outlier_tukey = 1.
VARIABLE LABELS flag_vconst_outlier_tukey "Flag: vconst possible Tukey outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND vconst_tukey_ok = 0).
  PRINT /"Outliers of vconst not assessed: fewer than 20 valid values or zero spread. The "
  /"flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid vconst_values vconst_n_valid vconst_tukey_ok vconst_q1 vconst_q3
  vconst_iqr vconst_lower_tukey vconst_upper_tukey.

* -----------------------------------------------------------------------------.
* Step ID: mad.
* Step type: outlier_flag.
* Variables: v19, v20, quarterly_farm_sales_total_lcu, vconst.
* Rationale: Verification check mad.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
* WARNING: SPSS v18 mad outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of v19 need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE v19_values_2 = v19.
COMPUTE work_valid = NOT MISSING(v19_values_2).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /v19_n_valid_2=NU(v19_values_2).
SORT CASES BY work_valid (D) v19_values_2 (A).
EXECUTE.
COMPUTE work_position = (v19_n_valid_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = v19_values_2.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v19_n_valid_2)) work_high = v19_values_2.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v19_median = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE absdev_v19 = ABS(v19_values_2 - v19_median).
SORT CASES BY work_valid (D) absdev_v19 (A).
EXECUTE.
COMPUTE work_position = (v19_n_valid_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = absdev_v19.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v19_n_valid_2)) work_high = absdev_v19.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v19_mad = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE v19_mad = v19_mad * 1.4826.
COMPUTE v19_mad_ok = 0.
IF (v19_n_valid_2 >= 20 AND v19_mad > 0) v19_mad_ok = 1.
NUMERIC flag_v19_outlier_mad (F1.0).
COMPUTE flag_v19_outlier_mad = 0.
IF ((v19_mad_ok = 0) OR (MISSING(v19))) flag_v19_outlier_mad = $SYSMIS.
IF ((v19_mad_ok = 1) AND (NOT MISSING(v19)) AND (ABS(v19 - v19_median) / v19_mad > 3.5)) flag_v19_outlier_mad = 1.
VARIABLE LABELS flag_v19_outlier_mad "Flag: v19 possible MAD outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND v19_mad_ok = 0).
  PRINT /"Outliers of v19 not assessed: fewer than 20 valid values or zero spread. The "
  /"flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid v19_values_2 v19_n_valid_2 v19_mad_ok v19_median absdev_v19 v19_mad.
* WARNING: SPSS v18 mad outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of v20 need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE v20_values_2 = v20.
COMPUTE work_valid = NOT MISSING(v20_values_2).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /v20_n_valid_2=NU(v20_values_2).
SORT CASES BY work_valid (D) v20_values_2 (A).
EXECUTE.
COMPUTE work_position = (v20_n_valid_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = v20_values_2.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v20_n_valid_2)) work_high = v20_values_2.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v20_median = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE absdev_v20 = ABS(v20_values_2 - v20_median).
SORT CASES BY work_valid (D) absdev_v20 (A).
EXECUTE.
COMPUTE work_position = (v20_n_valid_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = absdev_v20.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, v20_n_valid_2)) work_high = absdev_v20.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE v20_mad = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE v20_mad = v20_mad * 1.4826.
COMPUTE v20_mad_ok = 0.
IF (v20_n_valid_2 >= 20 AND v20_mad > 0) v20_mad_ok = 1.
NUMERIC flag_v20_outlier_mad (F1.0).
COMPUTE flag_v20_outlier_mad = 0.
IF ((v20_mad_ok = 0) OR (MISSING(v20))) flag_v20_outlier_mad = $SYSMIS.
IF ((v20_mad_ok = 1) AND (NOT MISSING(v20)) AND (ABS(v20 - v20_median) / v20_mad > 3.5)) flag_v20_outlier_mad = 1.
VARIABLE LABELS flag_v20_outlier_mad "Flag: v20 possible MAD outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND v20_mad_ok = 0).
  PRINT /"Outliers of v20 not assessed: fewer than 20 valid values or zero spread. The "
  /"flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid v20_values_2 v20_n_valid_2 v20_mad_ok v20_median absdev_v20 v20_mad.
* WARNING: SPSS v18 mad outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of quarterly_farm_sales_total_lcu need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE quarterly_farm_sales_total_val_2 = quarterly_farm_sales_total_lcu.
COMPUTE work_valid = NOT MISSING(quarterly_farm_sales_total_val_2).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group
  /quarterly_farm_sales_total_l_n_2=NU(quarterly_farm_sales_total_val_2).
SORT CASES BY work_valid (D) quarterly_farm_sales_total_val_2 (A).
EXECUTE.
COMPUTE work_position = (quarterly_farm_sales_total_l_n_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = quarterly_farm_sales_total_val_2.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, quarterly_farm_sales_total_l_n_2)) work_high =
  quarterly_farm_sales_total_val_2.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE quarterly_farm_sales_total_l_med = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all -
  work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE absdev_quarterly_farm_sales_tot = ABS(quarterly_farm_sales_total_val_2 - quarterly_farm_sales_total_l_med).
SORT CASES BY work_valid (D) absdev_quarterly_farm_sales_tot (A).
EXECUTE.
COMPUTE work_position = (quarterly_farm_sales_total_l_n_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = absdev_quarterly_farm_sales_tot.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, quarterly_farm_sales_total_l_n_2)) work_high =
  absdev_quarterly_farm_sales_tot.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE quarterly_farm_sales_total_l_mad = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all -
  work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE quarterly_farm_sales_total_l_mad = quarterly_farm_sales_total_l_mad * 1.4826.
COMPUTE quarterly_farm_sales_total_l_mok = 0.
IF (quarterly_farm_sales_total_l_n_2 >= 20 AND quarterly_farm_sales_total_l_mad > 0) quarterly_farm_sales_total_l_mok =
  1.
NUMERIC flag_quarterly_farm_sales_to_mad (F1.0).
COMPUTE flag_quarterly_farm_sales_to_mad = 0.
IF ((quarterly_farm_sales_total_l_mok = 0) OR (MISSING(quarterly_farm_sales_total_lcu)))
  flag_quarterly_farm_sales_to_mad = $SYSMIS.
IF ((quarterly_farm_sales_total_l_mok = 1) AND (NOT MISSING(quarterly_farm_sales_total_lcu)) AND
  (ABS(quarterly_farm_sales_total_lcu - quarterly_farm_sales_total_l_med) / quarterly_farm_sales_total_l_mad > 3.5))
  flag_quarterly_farm_sales_to_mad = 1.
VARIABLE LABELS flag_quarterly_farm_sales_to_mad "Flag: quarterly_farm_sales_total_lcu possible MAD outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND quarterly_farm_sales_total_l_mok = 0).
  PRINT /"Outliers of quarterly_farm_sales_total_lcu not assessed: fewer than 20 valid "
  /"values or zero spread. The flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid quarterly_farm_sales_total_val_2 quarterly_farm_sales_total_l_n_2
  quarterly_farm_sales_total_l_mok quarterly_farm_sales_total_l_med absdev_quarterly_farm_sales_tot
  quarterly_farm_sales_total_l_mad.
* WARNING: SPSS v18 mad outlier syntax has been run in PSPP, not in IBM SPSS; verify the flags before production use.
* Outliers of vconst need at least 20 valid values and a spread above zero.
COMPUTE row_order = $CASENUM.
COMPUTE work_group = 1.
COMPUTE vconst_values_2 = vconst.
COMPUTE work_valid = NOT MISSING(vconst_values_2).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /vconst_n_valid_2=NU(vconst_values_2).
SORT CASES BY work_valid (D) vconst_values_2 (A).
EXECUTE.
COMPUTE work_position = (vconst_n_valid_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = vconst_values_2.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, vconst_n_valid_2)) work_high = vconst_values_2.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE vconst_median = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE absdev_vconst = ABS(vconst_values_2 - vconst_median).
SORT CASES BY work_valid (D) absdev_vconst (A).
EXECUTE.
COMPUTE work_position = (vconst_n_valid_2 - 1) * 0.5 + 1.
COMPUTE work_low = $SYSMIS.
COMPUTE work_high = $SYSMIS.
IF ($CASENUM = TRUNC(work_position)) work_low = absdev_vconst.
IF ($CASENUM = MIN(TRUNC(work_position) + 1, vconst_n_valid_2)) work_high = absdev_vconst.
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=work_group /work_low_all=MAX(work_low) /work_high_all=MAX(work_high).
COMPUTE vconst_mad = work_low_all + (work_position - TRUNC(work_position)) * (work_high_all - work_low_all).
EXECUTE.
DELETE VARIABLES work_position work_low work_high work_low_all work_high_all.
COMPUTE vconst_mad = vconst_mad * 1.4826.
COMPUTE vconst_mad_ok = 0.
IF (vconst_n_valid_2 >= 20 AND vconst_mad > 0) vconst_mad_ok = 1.
NUMERIC flag_vconst_outlier_mad (F1.0).
COMPUTE flag_vconst_outlier_mad = 0.
IF ((vconst_mad_ok = 0) OR (MISSING(vconst))) flag_vconst_outlier_mad = $SYSMIS.
IF ((vconst_mad_ok = 1) AND (NOT MISSING(vconst)) AND (ABS(vconst - vconst_median) / vconst_mad > 3.5))
  flag_vconst_outlier_mad = 1.
VARIABLE LABELS flag_vconst_outlier_mad "Flag: vconst possible MAD outlier".
EXECUTE.
DO IF ($CASENUM = 1 AND vconst_mad_ok = 0).
  PRINT /"Outliers of vconst not assessed: fewer than 20 valid values or zero spread. The "
  /"flag is missing for every record.".
END IF.
EXECUTE.
SORT CASES BY row_order.
EXECUTE.
DELETE VARIABLES row_order work_group work_valid vconst_values_2 vconst_n_valid_2 vconst_mad_ok vconst_median
  absdev_vconst vconst_mad.

* -----------------------------------------------------------------------------.
* Step ID: indicators.
* Step type: missingness_diagnosis.
* Variables: form_code, district, hours, age.
* Rationale: Verification check indicators.
* Citation: IHSN_DDI.
* Review requirement: Automatic step.
* -----------------------------------------------------------------------------.
FREQUENCIES VARIABLES=form_code district hours age /FORMAT=NOTABLE /MISSING=INCLUDE.
NUMERIC missing_form_code (F1.0).
COMPUTE missing_form_code = 0.
IF ((RTRIM(form_code) = "" OR form_code = "NK")) missing_form_code = 1.
VARIABLE LABELS missing_form_code "Indicator: form_code is missing".
EXECUTE.
NUMERIC missing_district (F1.0).
COMPUTE missing_district = 0.
IF ((RTRIM(district) = "" OR district = "NK")) missing_district = 1.
VARIABLE LABELS missing_district "Indicator: district is missing".
EXECUTE.
NUMERIC missing_hours (F1.0).
COMPUTE missing_hours = 0.
IF (MISSING(hours)) missing_hours = 1.
VARIABLE LABELS missing_hours "Indicator: hours is missing".
EXECUTE.
NUMERIC missing_age (F1.0).
COMPUTE missing_age = 0.
IF (MISSING(age)) missing_age = 1.
VARIABLE LABELS missing_age "Indicator: age is missing".
EXECUTE.

* Verification: compare each flag with the expected counts.
COMPUTE kit_group = 1.
COMPUTE kit_passed = 0.
EXECUTE.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_age_range = 1) kit_is1 = 1.
IF (flag_age_range = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_age_range).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 26 AND kit_nm = 2) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 26 AND kit_nm = 2).
  PRINT /"PASS flag_age_range".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_age_range: expected 1/0/missing 2/26/2, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_score_range = 1) kit_is1 = 1.
IF (flag_score_range = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_score_range).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 27 AND kit_nm = 1) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 27 AND kit_nm = 1).
  PRINT /"PASS flag_score_range".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_score_range: expected 1/0/missing 2/27/1, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_region_domain = 1) kit_is1 = 1.
IF (flag_region_domain = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_region_domain).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 26 AND kit_nm = 2) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 26 AND kit_nm = 2).
  PRINT /"PASS flag_region_domain".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_region_domain: expected 1/0/missing 2/26/2, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_district_domain = 1) kit_is1 = 1.
IF (flag_district_domain = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_district_domain).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 25 AND kit_nm = 3) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 25 AND kit_nm = 3).
  PRINT /"PASS flag_district_domain".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_district_domain: expected 1/0/missing 2/25/3, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_hours_skip_pattern = 1) kit_is1 = 1.
IF (flag_hours_skip_pattern = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_hours_skip_pattern).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4).
  PRINT /"PASS flag_hours_skip_pattern".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_hours_skip_pattern: expected 1/0/missing 2/24/4, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_pension_structural_missing = 1) kit_is1 = 1.
IF (flag_pension_structural_missing = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_pension_structural_missing).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4).
  PRINT /"PASS flag_pension_structural_missing".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_pension_structural_missing: expected 1/0/missing 2/24/4, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_compound_consistency = 1) kit_is1 = 1.
IF (flag_compound_consistency = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_compound_consistency).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 3 AND kit_n0 = 20 AND kit_nm = 7) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 3 AND kit_n0 = 20 AND kit_nm = 7).
  PRINT /"PASS flag_compound_consistency".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_compound_consistency: expected 1/0/missing 3/20/7, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_blank_consistency = 1) kit_is1 = 1.
IF (flag_blank_consistency = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_blank_consistency).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4).
  PRINT /"PASS flag_blank_consistency".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_blank_consistency: expected 1/0/missing 2/24/4, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_negated_consistency = 1) kit_is1 = 1.
IF (flag_negated_consistency = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_negated_consistency).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 3 AND kit_n0 = 24 AND kit_nm = 3) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 3 AND kit_n0 = 24 AND kit_nm = 3).
  PRINT /"PASS flag_negated_consistency".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_negated_consistency: expected 1/0/missing 3/24/3, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_pair_duplicate_id = 1) kit_is1 = 1.
IF (flag_pair_duplicate_id = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_pair_duplicate_id).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 24 AND kit_nm = 4).
  PRINT /"PASS flag_pair_duplicate_id".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_pair_duplicate_id: expected 1/0/missing 2/24/4, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_pair_missing_id = 1) kit_is1 = 1.
IF (flag_pair_missing_id = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_pair_missing_id).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 4 AND kit_n0 = 26 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 4 AND kit_n0 = 26 AND kit_nm = 0).
  PRINT /"PASS flag_pair_missing_id".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_pair_missing_id: expected 1/0/missing 4/26/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_house_duplicate_id = 1) kit_is1 = 1.
IF (flag_house_duplicate_id = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_house_duplicate_id).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 7 AND kit_n0 = 21 AND kit_nm = 2) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 7 AND kit_n0 = 21 AND kit_nm = 2).
  PRINT /"PASS flag_house_duplicate_id".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_house_duplicate_id: expected 1/0/missing 7/21/2, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_house_missing_id = 1) kit_is1 = 1.
IF (flag_house_missing_id = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_house_missing_id).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0).
  PRINT /"PASS flag_house_missing_id".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_house_missing_id: expected 1/0/missing 2/28/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_form_duplicate_id = 1) kit_is1 = 1.
IF (flag_form_duplicate_id = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_form_duplicate_id).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 4 AND kit_n0 = 22 AND kit_nm = 4) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 4 AND kit_n0 = 22 AND kit_nm = 4).
  PRINT /"PASS flag_form_duplicate_id".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_form_duplicate_id: expected 1/0/missing 4/22/4, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_form_missing_id = 1) kit_is1 = 1.
IF (flag_form_missing_id = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_form_missing_id).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 4 AND kit_n0 = 26 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 4 AND kit_n0 = 26 AND kit_nm = 0).
  PRINT /"PASS flag_form_missing_id".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_form_missing_id: expected 1/0/missing 4/26/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_range_codes_range = 1) kit_is1 = 1.
IF (flag_range_codes_range = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_range_codes_range).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 1 AND kit_n0 = 25 AND kit_nm = 4) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 1 AND kit_n0 = 25 AND kit_nm = 4).
  PRINT /"PASS flag_range_codes_range".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_range_codes_range: expected 1/0/missing 1/25/4, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_recode_codes_range = 1) kit_is1 = 1.
IF (flag_recode_codes_range = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_recode_codes_range).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 1 AND kit_n0 = 25 AND kit_nm = 4) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 1 AND kit_n0 = 25 AND kit_nm = 4).
  PRINT /"PASS flag_recode_codes_range".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_recode_codes_range: expected 1/0/missing 1/25/4, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_household_monthly_inc_range = 1) kit_is1 = 1.
IF (flag_household_monthly_inc_range = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_household_monthly_inc_range).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 27 AND kit_nm = 1) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 27 AND kit_nm = 1).
  PRINT /"PASS flag_household_monthly_inc_range".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_household_monthly_inc_range: expected 1/0/missing 2/27/1, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_v19_outlier_tukey = 1) kit_is1 = 1.
IF (flag_v19_outlier_tukey = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_v19_outlier_tukey).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30).
  PRINT /"PASS flag_v19_outlier_tukey".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_v19_outlier_tukey: expected 1/0/missing 0/0/30, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_v19_outlier_mad = 1) kit_is1 = 1.
IF (flag_v19_outlier_mad = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_v19_outlier_mad).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30).
  PRINT /"PASS flag_v19_outlier_mad".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_v19_outlier_mad: expected 1/0/missing 0/0/30, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_v20_outlier_tukey = 1) kit_is1 = 1.
IF (flag_v20_outlier_tukey = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_v20_outlier_tukey).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 1 AND kit_n0 = 19 AND kit_nm = 10) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 1 AND kit_n0 = 19 AND kit_nm = 10).
  PRINT /"PASS flag_v20_outlier_tukey".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_v20_outlier_tukey: expected 1/0/missing 1/19/10, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_v20_outlier_mad = 1) kit_is1 = 1.
IF (flag_v20_outlier_mad = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_v20_outlier_mad).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 1 AND kit_n0 = 19 AND kit_nm = 10) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 1 AND kit_n0 = 19 AND kit_nm = 10).
  PRINT /"PASS flag_v20_outlier_mad".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_v20_outlier_mad: expected 1/0/missing 1/19/10, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_quarterly_farm_sales_tukey = 1) kit_is1 = 1.
IF (flag_quarterly_farm_sales_tukey = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_quarterly_farm_sales_tukey).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0).
  PRINT /"PASS flag_quarterly_farm_sales_tukey".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_quarterly_farm_sales_tukey: expected 1/0/missing 2/28/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_quarterly_farm_sales_to_mad = 1) kit_is1 = 1.
IF (flag_quarterly_farm_sales_to_mad = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_quarterly_farm_sales_to_mad).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0).
  PRINT /"PASS flag_quarterly_farm_sales_to_mad".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_quarterly_farm_sales_to_mad: expected 1/0/missing 2/28/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_vconst_outlier_tukey = 1) kit_is1 = 1.
IF (flag_vconst_outlier_tukey = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_vconst_outlier_tukey).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30).
  PRINT /"PASS flag_vconst_outlier_tukey".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_vconst_outlier_tukey: expected 1/0/missing 0/0/30, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (flag_vconst_outlier_mad = 1) kit_is1 = 1.
IF (flag_vconst_outlier_mad = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(flag_vconst_outlier_mad).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 0 AND kit_n0 = 0 AND kit_nm = 30).
  PRINT /"PASS flag_vconst_outlier_mad".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL flag_vconst_outlier_mad: expected 1/0/missing 0/0/30, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (missing_form_code = 1) kit_is1 = 1.
IF (missing_form_code = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(missing_form_code).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 4 AND kit_n0 = 26 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 4 AND kit_n0 = 26 AND kit_nm = 0).
  PRINT /"PASS missing_form_code".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL missing_form_code: expected 1/0/missing 4/26/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (missing_district = 1) kit_is1 = 1.
IF (missing_district = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(missing_district).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 3 AND kit_n0 = 27 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 3 AND kit_n0 = 27 AND kit_nm = 0).
  PRINT /"PASS missing_district".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL missing_district: expected 1/0/missing 3/27/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (missing_hours = 1) kit_is1 = 1.
IF (missing_hours = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(missing_hours).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 6 AND kit_n0 = 24 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 6 AND kit_n0 = 24 AND kit_nm = 0).
  PRINT /"PASS missing_hours".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL missing_hours: expected 1/0/missing 6/24/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
COMPUTE kit_is1 = 0.
COMPUTE kit_is0 = 0.
IF (missing_age = 1) kit_is1 = 1.
IF (missing_age = 0) kit_is0 = 1.
COMPUTE kit_ism = MISSING(missing_age).
EXECUTE.
AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).
IF (kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0) kit_passed = kit_passed + 1.
DO IF ($CASENUM = 1 AND kit_n1 = 2 AND kit_n0 = 28 AND kit_nm = 0).
  PRINT /"PASS missing_age".
ELSE IF ($CASENUM = 1).
  PRINT /"FAIL missing_age: expected 1/0/missing 2/28/0, found " kit_n1 kit_n0 kit_nm.
END IF.
EXECUTE.
DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.
DO IF ($CASENUM = 1 AND kit_passed = 30).
  PRINT /"FINAL RESULT: PASS, 30 of 30 flags".
ELSE IF ($CASENUM = 1).
  PRINT /"FINAL RESULT: FAIL, flags that passed out of 30: " kit_passed.
END IF.
EXECUTE.
