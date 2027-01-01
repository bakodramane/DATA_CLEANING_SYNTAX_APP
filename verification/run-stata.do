* Verification kit for Stata v14. Generated file: do not edit.
* See README.md. This do-file has not been run in Stata.
clear all
set more off
* Set the folder that holds this kit. It is the only path to set.
cd "C:/path/to/verification"
import delimited using "verification.csv", delimiters(",") varnames(1) case(preserve) stringcols(3 7) clear

* =============================================================================
* Survey Microdata Cleaning Syntax
* Generated target: Stata v14 do-file syntax
* Generation timestamp: 2027-01-01T00:00:00.000Z
* Cleaning Plan: Synthetic execution test
* Cleaning Plan ID: synthetic-execution-test-wizard-plan
* Cleaning Plan version: 0.1.0
* Version assumption: Stata v14
* Assumptions:
* - This plan was generated from imported metadata and selected rule-library recommendations.
* - Methodology preset: basic_validation.
* - Generated syntax should be reviewed before production use.
* - The application proposes checks and syntax only; it does not execute cleaning.
* WARNING: Review this generated syntax before production use
* No records are deleted and validation checks write flag variables
* =============================================================================

* Flag values: 1 = breach, 0 = pass, missing = the record cannot be assessed.
* Count breaches with == 1. The denominator is the records whose flag is not missing.
* Missingness indicators and missing-identifier flags are always 1 or 0.
* Skip and structural checks do not test whether a value is blank although required.

* Output names created by this script (name: step; source variables):
* - region_lbl: step_region_preserve_value_labels; region
* - employed_lbl: step_employed_preserve_value_labels; employed
* - flag_age_range: age; age
* - flag_score_range: score; score
* - flag_region_domain: domains; region
* - flag_district_domain: domains; district
* - flag_hours_skip_pattern: hours; hours
* - flag_pension_structural_missing: pension; pension
* - flag_compound_consistency: compound; hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst
* - flag_blank_consistency: blank; hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst
* - flag_negated_consistency: negated; hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst
* - flag_pair_duplicate_id: pair; hh_id, person_no
* - flag_pair_missing_id: pair; hh_id, person_no
* - flag_house_duplicate_id: house; hh_id
* - flag_house_missing_id: house; hh_id
* - flag_form_duplicate_id: form; form_code
* - flag_form_missing_id: form; form_code
* - flag_range_codes_range: codes; range_codes
* - flag_recode_codes_range: codes; recode_codes
* - flag_household_monthly_inc_range: income; household_monthly_income_amount
* - v19_q1: tukey; v19
* - v19_q3: tukey; v19
* - v19_iqr: tukey; v19
* - v19_lower_tukey: tukey; v19
* - v19_upper_tukey: tukey; v19
* - v19_n_valid: tukey; v19
* - v19_tukey_ok: tukey; v19
* - flag_v19_outlier_tukey: tukey; v19
* - v20_q1: tukey; v20
* - v20_q3: tukey; v20
* - v20_iqr: tukey; v20
* - v20_lower_tukey: tukey; v20
* - v20_upper_tukey: tukey; v20
* - v20_n_valid: tukey; v20
* - v20_tukey_ok: tukey; v20
* - flag_v20_outlier_tukey: tukey; v20
* - quarterly_farm_sales_total_lc_q1: tukey; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_lc_q3: tukey; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_l_iqr: tukey; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_lc_lo: tukey; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_lc_up: tukey; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_lcu_n: tukey; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_l_tok: tukey; quarterly_farm_sales_total_lcu
* - flag_quarterly_farm_sales_tukey: tukey; quarterly_farm_sales_total_lcu
* - vconst_q1: tukey; vconst
* - vconst_q3: tukey; vconst
* - vconst_iqr: tukey; vconst
* - vconst_lower_tukey: tukey; vconst
* - vconst_upper_tukey: tukey; vconst
* - vconst_n_valid: tukey; vconst
* - vconst_tukey_ok: tukey; vconst
* - flag_vconst_outlier_tukey: tukey; vconst
* - v19_median: mad; v19
* - v19_mad: mad; v19
* - v19_n_valid_2: mad; v19
* - v19_mad_ok: mad; v19
* - absdev_v19: mad; v19
* - flag_v19_outlier_mad: mad; v19
* - v20_median: mad; v20
* - v20_mad: mad; v20
* - v20_n_valid_2: mad; v20
* - v20_mad_ok: mad; v20
* - absdev_v20: mad; v20
* - flag_v20_outlier_mad: mad; v20
* - quarterly_farm_sales_total_l_med: mad; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_l_mad: mad; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_l_n_2: mad; quarterly_farm_sales_total_lcu
* - quarterly_farm_sales_total_l_mok: mad; quarterly_farm_sales_total_lcu
* - absdev_quarterly_farm_sales_tot: mad; quarterly_farm_sales_total_lcu
* - flag_quarterly_farm_sales_to_mad: mad; quarterly_farm_sales_total_lcu
* - vconst_median: mad; vconst
* - vconst_mad: mad; vconst
* - vconst_n_valid_2: mad; vconst
* - vconst_mad_ok: mad; vconst
* - absdev_vconst: mad; vconst
* - flag_vconst_outlier_mad: mad; vconst
* - missing_form_code: indicators; form_code
* - missing_district: indicators; district
* - missing_hours: indicators; hours
* - missing_age: indicators; age
* - row_order: temporary object
* - work_copies: temporary object
* - work_value: temporary object
* - miss_hh_id: temporary object; hh_id
* - miss_person_no: temporary object; person_no
* Columns in your data that are not in the dictionary cannot be checked for name clashes.

* Empty and space-only text counts as missing.
local miss_hh_id "missing(hh_id)"
capture confirm string variable hh_id
if _rc == 0 {
    local miss_hh_id `"trim(hh_id) == """'
}
local miss_person_no "missing(person_no)"
capture confirm string variable person_no
if _rc == 0 {
    local miss_person_no `"trim(person_no) == """'
}

* -----------------------------------------------------------------------------
* Step ID: step_hh_id_preserve_variable_label
* Step type: variable_label
* Variables: hh_id
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable hh_id "Household"

* -----------------------------------------------------------------------------
* Step ID: step_person_no_preserve_variable_label
* Step type: variable_label
* Variables: person_no
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable person_no "Person"

* -----------------------------------------------------------------------------
* Step ID: step_form_code_preserve_variable_label
* Step type: variable_label
* Variables: form_code
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable form_code "Form code"

* -----------------------------------------------------------------------------
* Step ID: step_age_preserve_variable_label
* Step type: variable_label
* Variables: age
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable age "Age"

* -----------------------------------------------------------------------------
* Step ID: step_score_preserve_variable_label
* Step type: variable_label
* Variables: score
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable score "Score"

* -----------------------------------------------------------------------------
* Step ID: step_region_preserve_variable_label
* Step type: variable_label
* Variables: region
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable region "Region"

* -----------------------------------------------------------------------------
* Step ID: step_region_preserve_value_labels
* Step type: value_label
* Variables: region
* Rationale: Value labels document the meaning of categorical survey codes and reduce interpretation errors.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label define region_lbl 1 "North" 2 "Centre" 3 "South", replace
label values region region_lbl

* -----------------------------------------------------------------------------
* Step ID: step_district_preserve_variable_label
* Step type: variable_label
* Variables: district
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable district "District"

* -----------------------------------------------------------------------------
* Step ID: step_district_preserve_value_labels
* Step type: value_label
* Variables: district
* Rationale: Value labels document the meaning of categorical survey codes and reduce interpretation errors.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* WARNING: Stata cannot attach some value labels of "district"; they are listed in a comment.
* Stata labels only integers and .a to .z on numeric variables. Not labelled for district: D01 = D01; D02 = D02; D03 = D03; D04 = D04; D05 = D05; D06 = D06; D07 = D07; D08 = D08; D09 = D09; D10 = D10; D11 = D11; D12 = D12

* -----------------------------------------------------------------------------
* Step ID: step_employed_preserve_variable_label
* Step type: variable_label
* Variables: employed
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable employed "Employed"

* -----------------------------------------------------------------------------
* Step ID: step_employed_preserve_value_labels
* Step type: value_label
* Variables: employed
* Rationale: Value labels document the meaning of categorical survey codes and reduce interpretation errors.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label define employed_lbl 1 "Yes" 2 "No", replace
label values employed employed_lbl

* -----------------------------------------------------------------------------
* Step ID: step_hours_preserve_variable_label
* Step type: variable_label
* Variables: hours
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable hours "Hours"

* -----------------------------------------------------------------------------
* Step ID: step_pension_preserve_variable_label
* Step type: variable_label
* Variables: pension
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable pension "Pension"

* -----------------------------------------------------------------------------
* Step ID: step_range_codes_preserve_variable_label
* Step type: variable_label
* Variables: range_codes
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable range_codes "Five codes"

* -----------------------------------------------------------------------------
* Step ID: step_recode_codes_preserve_variable_label
* Step type: variable_label
* Variables: recode_codes
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable recode_codes "Four codes"

* -----------------------------------------------------------------------------
* Step ID: step_household_monthly_income_amount_preserve_variable_label
* Step type: variable_label
* Variables: household_monthly_income_amount
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable household_monthly_income_amount "Income"

* -----------------------------------------------------------------------------
* Step ID: step_v19_preserve_variable_label
* Step type: variable_label
* Variables: v19
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable v19 "Nineteen values"

* -----------------------------------------------------------------------------
* Step ID: step_v20_preserve_variable_label
* Step type: variable_label
* Variables: v20
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable v20 "Twenty values"

* -----------------------------------------------------------------------------
* Step ID: step_quarterly_farm_sales_total_lcu_preserve_variable_label
* Step type: variable_label
* Variables: quarterly_farm_sales_total_lcu
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable quarterly_farm_sales_total_lcu "Thirty values"

* -----------------------------------------------------------------------------
* Step ID: step_vconst_preserve_variable_label
* Step type: variable_label
* Variables: vconst
* Rationale: Survey variable labels preserve questionnaire and codebook meaning during analysis.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
label variable vconst "No spread"

* -----------------------------------------------------------------------------
* Step ID: step_form_code_declare_missing_codes
* Step type: missing_value_declaration
* Variables: form_code
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for form_code: "NK"
* Text codes of form_code are blanked, as R and Python recode them.
capture confirm string variable form_code
if _rc == 0 {
    replace form_code = "" if inlist(form_code, "NK")
}

* -----------------------------------------------------------------------------
* Step ID: step_age_declare_missing_codes
* Step type: missing_value_declaration
* Variables: age
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for age: 999
* mvdecode converts declared nonresponse codes to Stata system missing; review before running
mvdecode age, mv(999)

* -----------------------------------------------------------------------------
* Step ID: step_region_declare_missing_codes
* Step type: missing_value_declaration
* Variables: region
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for region: 9
* mvdecode converts declared nonresponse codes to Stata system missing; review before running
mvdecode region, mv(9)

* -----------------------------------------------------------------------------
* Step ID: step_district_declare_missing_codes
* Step type: missing_value_declaration
* Variables: district
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for district: "NK"
* Text codes of district are blanked, as R and Python recode them.
capture confirm string variable district
if _rc == 0 {
    replace district = "" if inlist(district, "NK")
}

* -----------------------------------------------------------------------------
* Step ID: step_employed_declare_missing_codes
* Step type: missing_value_declaration
* Variables: employed
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for employed: 9
* mvdecode converts declared nonresponse codes to Stata system missing; review before running
mvdecode employed, mv(9)

* -----------------------------------------------------------------------------
* Step ID: step_hours_declare_missing_codes
* Step type: missing_value_declaration
* Variables: hours
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for hours: -7
* mvdecode converts declared nonresponse codes to Stata system missing; review before running
mvdecode hours, mv(-7)

* -----------------------------------------------------------------------------
* Step ID: step_range_codes_declare_missing_codes
* Step type: missing_value_declaration
* Variables: range_codes
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for range_codes: 95 96 97 98 99
* mvdecode converts declared nonresponse codes to Stata system missing; review before running
mvdecode range_codes, mv(95 96 97 98 99)

* -----------------------------------------------------------------------------
* Step ID: step_recode_codes_declare_missing_codes
* Step type: missing_value_declaration
* Variables: recode_codes
* Rationale: Declared missing-value codes should be explicit before analysis so nonresponse is not treated as valid data.
* Citation: DE_WAAL_2011, IHSN_DDI
* Review requirement: Requires user review
* -----------------------------------------------------------------------------
* Declared missing codes for recode_codes: -9 -7 555 999
* mvdecode converts declared nonresponse codes to Stata system missing; review before running
mvdecode recode_codes, mv(-9 -7 555 999)

* -----------------------------------------------------------------------------
* Step ID: age
* Step type: range_check
* Variables: age
* Rationale: Verification check age.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
generate byte flag_age_range = 0
replace flag_age_range = . if missing(age)
replace flag_age_range = 1 if (!missing(age)) & ((age < 0) | (age > 120))
label variable flag_age_range "Flag: age outside expected range"

* -----------------------------------------------------------------------------
* Step ID: score
* Step type: range_check
* Variables: score
* Rationale: Verification check score.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
generate byte flag_score_range = 0
replace flag_score_range = . if missing(score)
replace flag_score_range = 1 if (!missing(score)) & (score < 0)
label variable flag_score_range "Flag: score outside expected range"

* -----------------------------------------------------------------------------
* Step ID: domains
* Step type: domain_check
* Variables: region, district
* Rationale: Verification check domains.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
generate byte flag_region_domain = 0
replace flag_region_domain = . if missing(region)
replace flag_region_domain = 1 if (!missing(region)) & (!inlist(region, 1, 2, 3, 9))
label variable flag_region_domain "Flag: region outside allowed domain"
generate byte flag_district_domain = 0
replace flag_district_domain = . if (trim(district) == "" | district == "NK")
replace flag_district_domain = 1 if (!(trim(district) == "" | district == "NK")) & (!(inlist(district, "D01", "D02", "D03", "D04", "D05", "D06", "D07", "D08", "D09") | inlist(district, "D10", "D11", "D12", "NK")))
label variable flag_district_domain "Flag: district outside allowed domain"

* -----------------------------------------------------------------------------
* Step ID: hours
* Step type: skip_pattern_check
* Variables: hours, employed
* Rationale: Verification check hours.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* WARNING: Stata skip-pattern checks use simple applicability conditions and only flag possible routing violations.
* Applicable when: employed == 1
generate byte flag_hours_skip_pattern = 0
replace flag_hours_skip_pattern = . if missing(employed)
replace flag_hours_skip_pattern = 1 if (!missing(hours)) & ((!missing(employed)) & (employed != 1))
label variable flag_hours_skip_pattern "Flag: hours present outside skip pattern"

* -----------------------------------------------------------------------------
* Step ID: pension
* Step type: structural_missing_check
* Variables: pension, employed
* Rationale: Verification check pension.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* WARNING: Stata structural-missing checks are rendered as review flags only; values are not recoded or imputed.
* Structural-missing condition: employed == 1
generate byte flag_pension_structural_missing = 0
replace flag_pension_structural_missing = . if missing(employed)
replace flag_pension_structural_missing = 1 if (!missing(pension)) & ((!missing(employed)) & (employed == 1))
label variable flag_pension_structural_missing "Flag: pension present when structurally missing"

* -----------------------------------------------------------------------------
* Step ID: compound
* Step type: consistency_check
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst
* Rationale: Verification check compound.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* WARNING: Stata consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* Flag condition: age < 15 and (employed == 1 or hours > 0)
generate byte flag_compound_consistency = 0
replace flag_compound_consistency = . if (missing(age)) | (missing(employed)) | (missing(hours))
replace flag_compound_consistency = 1 if ((!missing(age)) & (age < 15)) & (((!missing(employed)) & (employed == 1)) | ((!missing(hours)) & (hours > 0)))
label variable flag_compound_consistency "Flag: consistency review for compound"

* -----------------------------------------------------------------------------
* Step ID: blank
* Step type: consistency_check
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst
* Rationale: Verification check blank.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* WARNING: Stata consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* Flag condition: hours missing and employed == 1
generate byte flag_blank_consistency = 0
replace flag_blank_consistency = . if missing(employed)
replace flag_blank_consistency = 1 if (missing(hours)) & ((!missing(employed)) & (employed == 1))
label variable flag_blank_consistency "Flag: consistency review for blank"

* -----------------------------------------------------------------------------
* Step ID: negated
* Step type: consistency_check
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst
* Rationale: Verification check negated.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* WARNING: Stata consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* Flag condition: not (age >= 15 or score > 50) and region in (1, 2)
generate byte flag_negated_consistency = 0
replace flag_negated_consistency = . if (missing(age)) | (missing(score)) | (missing(region))
replace flag_negated_consistency = 1 if (((!missing(age)) & (age < 15)) & ((!missing(score)) & (score <= 50))) & ((!missing(region)) & ((region == 1) | (region == 2)))
label variable flag_negated_consistency "Flag: consistency review for negated"

* -----------------------------------------------------------------------------
* Step ID: note
* Step type: consistency_check
* Variables: hh_id, person_no, form_code, age, score, region, district, employed, hours, pension, range_codes, recode_codes, household_monthly_income_amount, v19, v20, quarterly_farm_sales_total_lcu, vconst
* Rationale: Verification check note.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* WARNING: Stata consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
* WARNING: Condition of step "note" requires adaptation: the text is not a supported condition. No check was generated.
* Condition text, not executed: Ask if respondent is employed

* -----------------------------------------------------------------------------
* Step ID: pair
* Step type: duplicate_id_check
* Variables: hh_id, person_no
* Rationale: Verification check pair.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* Duplicate identifier checks tag records; no records are deleted.
generate byte flag_pair_missing_id = 0
replace flag_pair_missing_id = 1 if ((`miss_hh_id')) | ((`miss_person_no'))
label variable flag_pair_missing_id "Flag: blank identifier in hh_id person_no"
tempvar work_copies
duplicates tag hh_id person_no, generate(`work_copies')
generate byte flag_pair_duplicate_id = `work_copies' > 0
replace flag_pair_duplicate_id = . if flag_pair_missing_id == 1
label variable flag_pair_duplicate_id "Flag: duplicate identifier for hh_id person_no"

* -----------------------------------------------------------------------------
* Step ID: house
* Step type: duplicate_id_check
* Variables: hh_id
* Rationale: Verification check house.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* Duplicate identifier checks tag records; no records are deleted.
generate byte flag_house_missing_id = 0
replace flag_house_missing_id = 1 if (`miss_hh_id')
label variable flag_house_missing_id "Flag: blank identifier in hh_id"
tempvar work_copies
duplicates tag hh_id, generate(`work_copies')
generate byte flag_house_duplicate_id = `work_copies' > 0
replace flag_house_duplicate_id = . if flag_house_missing_id == 1
label variable flag_house_duplicate_id "Flag: duplicate identifier for hh_id"

* -----------------------------------------------------------------------------
* Step ID: form
* Step type: duplicate_id_check
* Variables: form_code
* Rationale: Verification check form.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* Duplicate identifier checks tag records; no records are deleted.
generate byte flag_form_missing_id = 0
replace flag_form_missing_id = 1 if (trim(form_code) == "" | form_code == "NK")
label variable flag_form_missing_id "Flag: blank identifier in form_code"
tempvar work_copies
duplicates tag form_code, generate(`work_copies')
generate byte flag_form_duplicate_id = `work_copies' > 0
replace flag_form_duplicate_id = . if flag_form_missing_id == 1
label variable flag_form_duplicate_id "Flag: duplicate identifier for form_code"

* -----------------------------------------------------------------------------
* Step ID: codes
* Step type: range_check
* Variables: range_codes, recode_codes
* Rationale: Verification check codes.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
generate byte flag_range_codes_range = 0
replace flag_range_codes_range = . if missing(range_codes)
replace flag_range_codes_range = 1 if (!missing(range_codes)) & ((range_codes < 0) | (range_codes > 90))
label variable flag_range_codes_range "Flag: range_codes outside expected range"
generate byte flag_recode_codes_range = 0
replace flag_recode_codes_range = . if missing(recode_codes)
replace flag_recode_codes_range = 1 if (!missing(recode_codes)) & ((recode_codes < 0) | (recode_codes > 100))
label variable flag_recode_codes_range "Flag: recode_codes outside expected range"

* -----------------------------------------------------------------------------
* Step ID: income
* Step type: range_check
* Variables: household_monthly_income_amount
* Rationale: Verification check income.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
generate byte flag_household_monthly_inc_range = 0
replace flag_household_monthly_inc_range = . if missing(household_monthly_income_amount)
replace flag_household_monthly_inc_range = 1 if (!missing(household_monthly_income_amount)) & ((household_monthly_income_amount < 0) | (household_monthly_income_amount > 1000))
label variable flag_household_monthly_inc_range "Flag: household_monthly_income_amount outside expected range"

* -----------------------------------------------------------------------------
* Step ID: tukey
* Step type: outlier_flag
* Variables: v19, v20, quarterly_farm_sales_total_lcu, vconst
* Rationale: Verification check tukey.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* Outliers of v19 need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = v19
quietly count if !missing(`work_value')
scalar v19_n_valid = r(N)
generate long `row_order' = _n
sort `work_value'
scalar v19_q1 = `work_value'[floor((scalar(v19_n_valid) - 1) * 0.25 + 1)] + ((scalar(v19_n_valid) - 1) * 0.25 + 1 - floor((scalar(v19_n_valid) - 1) * 0.25 + 1)) * (`work_value'[min(floor((scalar(v19_n_valid) - 1) * 0.25 + 1) + 1, scalar(v19_n_valid))] - `work_value'[floor((scalar(v19_n_valid) - 1) * 0.25 + 1)])
scalar v19_q3 = `work_value'[floor((scalar(v19_n_valid) - 1) * 0.75 + 1)] + ((scalar(v19_n_valid) - 1) * 0.75 + 1 - floor((scalar(v19_n_valid) - 1) * 0.75 + 1)) * (`work_value'[min(floor((scalar(v19_n_valid) - 1) * 0.75 + 1) + 1, scalar(v19_n_valid))] - `work_value'[floor((scalar(v19_n_valid) - 1) * 0.75 + 1)])
scalar v19_iqr = scalar(v19_q3) - scalar(v19_q1)
scalar v19_lower_tukey = scalar(v19_q1) - 1.5 * scalar(v19_iqr)
scalar v19_upper_tukey = scalar(v19_q3) + 1.5 * scalar(v19_iqr)
sort `row_order'
scalar v19_tukey_ok = scalar(v19_n_valid) >= 20 & !missing(scalar(v19_iqr)) & scalar(v19_iqr) > 0
if scalar(v19_tukey_ok) == 0 {
    display "Outliers of v19 not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_v19_outlier_tukey = 0
replace flag_v19_outlier_tukey = . if (scalar(v19_tukey_ok) == 0) | (missing(v19))
replace flag_v19_outlier_tukey = 1 if (scalar(v19_tukey_ok) == 1) & (!missing(v19)) & (v19 < scalar(v19_lower_tukey) | v19 > scalar(v19_upper_tukey))
label variable flag_v19_outlier_tukey "Flag: v19 possible Tukey outlier"
* Outliers of v20 need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = v20
quietly count if !missing(`work_value')
scalar v20_n_valid = r(N)
generate long `row_order' = _n
sort `work_value'
scalar v20_q1 = `work_value'[floor((scalar(v20_n_valid) - 1) * 0.25 + 1)] + ((scalar(v20_n_valid) - 1) * 0.25 + 1 - floor((scalar(v20_n_valid) - 1) * 0.25 + 1)) * (`work_value'[min(floor((scalar(v20_n_valid) - 1) * 0.25 + 1) + 1, scalar(v20_n_valid))] - `work_value'[floor((scalar(v20_n_valid) - 1) * 0.25 + 1)])
scalar v20_q3 = `work_value'[floor((scalar(v20_n_valid) - 1) * 0.75 + 1)] + ((scalar(v20_n_valid) - 1) * 0.75 + 1 - floor((scalar(v20_n_valid) - 1) * 0.75 + 1)) * (`work_value'[min(floor((scalar(v20_n_valid) - 1) * 0.75 + 1) + 1, scalar(v20_n_valid))] - `work_value'[floor((scalar(v20_n_valid) - 1) * 0.75 + 1)])
scalar v20_iqr = scalar(v20_q3) - scalar(v20_q1)
scalar v20_lower_tukey = scalar(v20_q1) - 1.5 * scalar(v20_iqr)
scalar v20_upper_tukey = scalar(v20_q3) + 1.5 * scalar(v20_iqr)
sort `row_order'
scalar v20_tukey_ok = scalar(v20_n_valid) >= 20 & !missing(scalar(v20_iqr)) & scalar(v20_iqr) > 0
if scalar(v20_tukey_ok) == 0 {
    display "Outliers of v20 not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_v20_outlier_tukey = 0
replace flag_v20_outlier_tukey = . if (scalar(v20_tukey_ok) == 0) | (missing(v20))
replace flag_v20_outlier_tukey = 1 if (scalar(v20_tukey_ok) == 1) & (!missing(v20)) & (v20 < scalar(v20_lower_tukey) | v20 > scalar(v20_upper_tukey))
label variable flag_v20_outlier_tukey "Flag: v20 possible Tukey outlier"
* Outliers of quarterly_farm_sales_total_lcu need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = quarterly_farm_sales_total_lcu
quietly count if !missing(`work_value')
scalar quarterly_farm_sales_total_lcu_n = r(N)
generate long `row_order' = _n
sort `work_value'
scalar quarterly_farm_sales_total_lc_q1 = `work_value'[floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.25 + 1)] + ((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.25 + 1 - floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.25 + 1)) * (`work_value'[min(floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.25 + 1) + 1, scalar(quarterly_farm_sales_total_lcu_n))] - `work_value'[floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.25 + 1)])
scalar quarterly_farm_sales_total_lc_q3 = `work_value'[floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.75 + 1)] + ((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.75 + 1 - floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.75 + 1)) * (`work_value'[min(floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.75 + 1) + 1, scalar(quarterly_farm_sales_total_lcu_n))] - `work_value'[floor((scalar(quarterly_farm_sales_total_lcu_n) - 1) * 0.75 + 1)])
scalar quarterly_farm_sales_total_l_iqr = scalar(quarterly_farm_sales_total_lc_q3) - scalar(quarterly_farm_sales_total_lc_q1)
scalar quarterly_farm_sales_total_lc_lo = scalar(quarterly_farm_sales_total_lc_q1) - 1.5 * scalar(quarterly_farm_sales_total_l_iqr)
scalar quarterly_farm_sales_total_lc_up = scalar(quarterly_farm_sales_total_lc_q3) + 1.5 * scalar(quarterly_farm_sales_total_l_iqr)
sort `row_order'
scalar quarterly_farm_sales_total_l_tok = scalar(quarterly_farm_sales_total_lcu_n) >= 20 & !missing(scalar(quarterly_farm_sales_total_l_iqr)) & scalar(quarterly_farm_sales_total_l_iqr) > 0
if scalar(quarterly_farm_sales_total_l_tok) == 0 {
    display "Outliers of quarterly_farm_sales_total_lcu not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_quarterly_farm_sales_tukey = 0
replace flag_quarterly_farm_sales_tukey = . if (scalar(quarterly_farm_sales_total_l_tok) == 0) | (missing(quarterly_farm_sales_total_lcu))
replace flag_quarterly_farm_sales_tukey = 1 if (scalar(quarterly_farm_sales_total_l_tok) == 1) & (!missing(quarterly_farm_sales_total_lcu)) & (quarterly_farm_sales_total_lcu < scalar(quarterly_farm_sales_total_lc_lo) | quarterly_farm_sales_total_lcu > scalar(quarterly_farm_sales_total_lc_up))
label variable flag_quarterly_farm_sales_tukey "Flag: quarterly_farm_sales_total_lcu possible Tukey outlier"
* Outliers of vconst need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = vconst
quietly count if !missing(`work_value')
scalar vconst_n_valid = r(N)
generate long `row_order' = _n
sort `work_value'
scalar vconst_q1 = `work_value'[floor((scalar(vconst_n_valid) - 1) * 0.25 + 1)] + ((scalar(vconst_n_valid) - 1) * 0.25 + 1 - floor((scalar(vconst_n_valid) - 1) * 0.25 + 1)) * (`work_value'[min(floor((scalar(vconst_n_valid) - 1) * 0.25 + 1) + 1, scalar(vconst_n_valid))] - `work_value'[floor((scalar(vconst_n_valid) - 1) * 0.25 + 1)])
scalar vconst_q3 = `work_value'[floor((scalar(vconst_n_valid) - 1) * 0.75 + 1)] + ((scalar(vconst_n_valid) - 1) * 0.75 + 1 - floor((scalar(vconst_n_valid) - 1) * 0.75 + 1)) * (`work_value'[min(floor((scalar(vconst_n_valid) - 1) * 0.75 + 1) + 1, scalar(vconst_n_valid))] - `work_value'[floor((scalar(vconst_n_valid) - 1) * 0.75 + 1)])
scalar vconst_iqr = scalar(vconst_q3) - scalar(vconst_q1)
scalar vconst_lower_tukey = scalar(vconst_q1) - 1.5 * scalar(vconst_iqr)
scalar vconst_upper_tukey = scalar(vconst_q3) + 1.5 * scalar(vconst_iqr)
sort `row_order'
scalar vconst_tukey_ok = scalar(vconst_n_valid) >= 20 & !missing(scalar(vconst_iqr)) & scalar(vconst_iqr) > 0
if scalar(vconst_tukey_ok) == 0 {
    display "Outliers of vconst not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_vconst_outlier_tukey = 0
replace flag_vconst_outlier_tukey = . if (scalar(vconst_tukey_ok) == 0) | (missing(vconst))
replace flag_vconst_outlier_tukey = 1 if (scalar(vconst_tukey_ok) == 1) & (!missing(vconst)) & (vconst < scalar(vconst_lower_tukey) | vconst > scalar(vconst_upper_tukey))
label variable flag_vconst_outlier_tukey "Flag: vconst possible Tukey outlier"

* -----------------------------------------------------------------------------
* Step ID: mad
* Step type: outlier_flag
* Variables: v19, v20, quarterly_farm_sales_total_lcu, vconst
* Rationale: Verification check mad.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
* Outliers of v19 need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = v19
quietly count if !missing(`work_value')
scalar v19_n_valid_2 = r(N)
generate long `row_order' = _n
sort `work_value'
scalar v19_median = `work_value'[floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1)] + ((scalar(v19_n_valid_2) - 1) * 0.5 + 1 - floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1)) * (`work_value'[min(floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1) + 1, scalar(v19_n_valid_2))] - `work_value'[floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1)])
tempvar absdev_v19
generate double `absdev_v19' = abs(`work_value' - scalar(v19_median))
sort `absdev_v19'
scalar v19_mad = (`absdev_v19'[floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1)] + ((scalar(v19_n_valid_2) - 1) * 0.5 + 1 - floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1)) * (`absdev_v19'[min(floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1) + 1, scalar(v19_n_valid_2))] - `absdev_v19'[floor((scalar(v19_n_valid_2) - 1) * 0.5 + 1)])) * 1.4826
sort `row_order'
scalar v19_mad_ok = scalar(v19_n_valid_2) >= 20 & !missing(scalar(v19_mad)) & scalar(v19_mad) > 0
if scalar(v19_mad_ok) == 0 {
    display "Outliers of v19 not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_v19_outlier_mad = 0
replace flag_v19_outlier_mad = . if (scalar(v19_mad_ok) == 0) | (missing(v19))
replace flag_v19_outlier_mad = 1 if (scalar(v19_mad_ok) == 1) & (!missing(v19)) & (abs(v19 - scalar(v19_median)) / scalar(v19_mad) > 3.5)
label variable flag_v19_outlier_mad "Flag: v19 possible MAD outlier"
* Outliers of v20 need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = v20
quietly count if !missing(`work_value')
scalar v20_n_valid_2 = r(N)
generate long `row_order' = _n
sort `work_value'
scalar v20_median = `work_value'[floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1)] + ((scalar(v20_n_valid_2) - 1) * 0.5 + 1 - floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1)) * (`work_value'[min(floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1) + 1, scalar(v20_n_valid_2))] - `work_value'[floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1)])
tempvar absdev_v20
generate double `absdev_v20' = abs(`work_value' - scalar(v20_median))
sort `absdev_v20'
scalar v20_mad = (`absdev_v20'[floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1)] + ((scalar(v20_n_valid_2) - 1) * 0.5 + 1 - floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1)) * (`absdev_v20'[min(floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1) + 1, scalar(v20_n_valid_2))] - `absdev_v20'[floor((scalar(v20_n_valid_2) - 1) * 0.5 + 1)])) * 1.4826
sort `row_order'
scalar v20_mad_ok = scalar(v20_n_valid_2) >= 20 & !missing(scalar(v20_mad)) & scalar(v20_mad) > 0
if scalar(v20_mad_ok) == 0 {
    display "Outliers of v20 not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_v20_outlier_mad = 0
replace flag_v20_outlier_mad = . if (scalar(v20_mad_ok) == 0) | (missing(v20))
replace flag_v20_outlier_mad = 1 if (scalar(v20_mad_ok) == 1) & (!missing(v20)) & (abs(v20 - scalar(v20_median)) / scalar(v20_mad) > 3.5)
label variable flag_v20_outlier_mad "Flag: v20 possible MAD outlier"
* Outliers of quarterly_farm_sales_total_lcu need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = quarterly_farm_sales_total_lcu
quietly count if !missing(`work_value')
scalar quarterly_farm_sales_total_l_n_2 = r(N)
generate long `row_order' = _n
sort `work_value'
scalar quarterly_farm_sales_total_l_med = `work_value'[floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1)] + ((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1 - floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1)) * (`work_value'[min(floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1) + 1, scalar(quarterly_farm_sales_total_l_n_2))] - `work_value'[floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1)])
tempvar absdev_quarterly_farm_sales_tot
generate double `absdev_quarterly_farm_sales_tot' = abs(`work_value' - scalar(quarterly_farm_sales_total_l_med))
sort `absdev_quarterly_farm_sales_tot'
scalar quarterly_farm_sales_total_l_mad = (`absdev_quarterly_farm_sales_tot'[floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1)] + ((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1 - floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1)) * (`absdev_quarterly_farm_sales_tot'[min(floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1) + 1, scalar(quarterly_farm_sales_total_l_n_2))] - `absdev_quarterly_farm_sales_tot'[floor((scalar(quarterly_farm_sales_total_l_n_2) - 1) * 0.5 + 1)])) * 1.4826
sort `row_order'
scalar quarterly_farm_sales_total_l_mok = scalar(quarterly_farm_sales_total_l_n_2) >= 20 & !missing(scalar(quarterly_farm_sales_total_l_mad)) & scalar(quarterly_farm_sales_total_l_mad) > 0
if scalar(quarterly_farm_sales_total_l_mok) == 0 {
    display "Outliers of quarterly_farm_sales_total_lcu not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_quarterly_farm_sales_to_mad = 0
replace flag_quarterly_farm_sales_to_mad = . if (scalar(quarterly_farm_sales_total_l_mok) == 0) | (missing(quarterly_farm_sales_total_lcu))
replace flag_quarterly_farm_sales_to_mad = 1 if (scalar(quarterly_farm_sales_total_l_mok) == 1) & (!missing(quarterly_farm_sales_total_lcu)) & (abs(quarterly_farm_sales_total_lcu - scalar(quarterly_farm_sales_total_l_med)) / scalar(quarterly_farm_sales_total_l_mad) > 3.5)
label variable flag_quarterly_farm_sales_to_mad "Flag: quarterly_farm_sales_total_lcu possible MAD outlier"
* Outliers of vconst need at least 20 valid values and a spread above zero.
tempvar work_value row_order
generate double `work_value' = vconst
quietly count if !missing(`work_value')
scalar vconst_n_valid_2 = r(N)
generate long `row_order' = _n
sort `work_value'
scalar vconst_median = `work_value'[floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1)] + ((scalar(vconst_n_valid_2) - 1) * 0.5 + 1 - floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1)) * (`work_value'[min(floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1) + 1, scalar(vconst_n_valid_2))] - `work_value'[floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1)])
tempvar absdev_vconst
generate double `absdev_vconst' = abs(`work_value' - scalar(vconst_median))
sort `absdev_vconst'
scalar vconst_mad = (`absdev_vconst'[floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1)] + ((scalar(vconst_n_valid_2) - 1) * 0.5 + 1 - floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1)) * (`absdev_vconst'[min(floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1) + 1, scalar(vconst_n_valid_2))] - `absdev_vconst'[floor((scalar(vconst_n_valid_2) - 1) * 0.5 + 1)])) * 1.4826
sort `row_order'
scalar vconst_mad_ok = scalar(vconst_n_valid_2) >= 20 & !missing(scalar(vconst_mad)) & scalar(vconst_mad) > 0
if scalar(vconst_mad_ok) == 0 {
    display "Outliers of vconst not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record."
}
generate byte flag_vconst_outlier_mad = 0
replace flag_vconst_outlier_mad = . if (scalar(vconst_mad_ok) == 0) | (missing(vconst))
replace flag_vconst_outlier_mad = 1 if (scalar(vconst_mad_ok) == 1) & (!missing(vconst)) & (abs(vconst - scalar(vconst_median)) / scalar(vconst_mad) > 3.5)
label variable flag_vconst_outlier_mad "Flag: vconst possible MAD outlier"

* -----------------------------------------------------------------------------
* Step ID: indicators
* Step type: missingness_diagnosis
* Variables: form_code, district, hours, age
* Rationale: Verification check indicators.
* Citation: IHSN_DDI
* Review requirement: Automatic step
* -----------------------------------------------------------------------------
misstable summarize form_code district hours age
generate byte missing_form_code = (trim(form_code) == "" | form_code == "NK")
label variable missing_form_code "Indicator: form_code is missing"
generate byte missing_district = (trim(district) == "" | district == "NK")
label variable missing_district "Indicator: district is missing"
generate byte missing_hours = missing(hours)
label variable missing_hours "Indicator: hours is missing"
generate byte missing_age = missing(age)
label variable missing_age "Indicator: age is missing"

* Verification: compare each flag with the expected counts.
local passed = 0
capture confirm variable flag_age_range, exact
if _rc != 0 {
    display "FAIL flag_age_range: the variable was not created"
}
else {
    quietly count if flag_age_range == 1
    local n1 = r(N)
    quietly count if flag_age_range == 0
    local n0 = r(N)
    quietly count if missing(flag_age_range)
    local nm = r(N)
    if `n1' == 2 & `n0' == 26 & `nm' == 2 {
        display "PASS flag_age_range"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_age_range: expected 1/0/missing 2/26/2, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_score_range, exact
if _rc != 0 {
    display "FAIL flag_score_range: the variable was not created"
}
else {
    quietly count if flag_score_range == 1
    local n1 = r(N)
    quietly count if flag_score_range == 0
    local n0 = r(N)
    quietly count if missing(flag_score_range)
    local nm = r(N)
    if `n1' == 2 & `n0' == 27 & `nm' == 1 {
        display "PASS flag_score_range"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_score_range: expected 1/0/missing 2/27/1, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_region_domain, exact
if _rc != 0 {
    display "FAIL flag_region_domain: the variable was not created"
}
else {
    quietly count if flag_region_domain == 1
    local n1 = r(N)
    quietly count if flag_region_domain == 0
    local n0 = r(N)
    quietly count if missing(flag_region_domain)
    local nm = r(N)
    if `n1' == 2 & `n0' == 26 & `nm' == 2 {
        display "PASS flag_region_domain"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_region_domain: expected 1/0/missing 2/26/2, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_district_domain, exact
if _rc != 0 {
    display "FAIL flag_district_domain: the variable was not created"
}
else {
    quietly count if flag_district_domain == 1
    local n1 = r(N)
    quietly count if flag_district_domain == 0
    local n0 = r(N)
    quietly count if missing(flag_district_domain)
    local nm = r(N)
    if `n1' == 2 & `n0' == 25 & `nm' == 3 {
        display "PASS flag_district_domain"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_district_domain: expected 1/0/missing 2/25/3, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_hours_skip_pattern, exact
if _rc != 0 {
    display "FAIL flag_hours_skip_pattern: the variable was not created"
}
else {
    quietly count if flag_hours_skip_pattern == 1
    local n1 = r(N)
    quietly count if flag_hours_skip_pattern == 0
    local n0 = r(N)
    quietly count if missing(flag_hours_skip_pattern)
    local nm = r(N)
    if `n1' == 2 & `n0' == 24 & `nm' == 4 {
        display "PASS flag_hours_skip_pattern"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_hours_skip_pattern: expected 1/0/missing 2/24/4, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_pension_structural_missing, exact
if _rc != 0 {
    display "FAIL flag_pension_structural_missing: the variable was not created"
}
else {
    quietly count if flag_pension_structural_missing == 1
    local n1 = r(N)
    quietly count if flag_pension_structural_missing == 0
    local n0 = r(N)
    quietly count if missing(flag_pension_structural_missing)
    local nm = r(N)
    if `n1' == 2 & `n0' == 24 & `nm' == 4 {
        display "PASS flag_pension_structural_missing"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_pension_structural_missing: expected 1/0/missing 2/24/4, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_compound_consistency, exact
if _rc != 0 {
    display "FAIL flag_compound_consistency: the variable was not created"
}
else {
    quietly count if flag_compound_consistency == 1
    local n1 = r(N)
    quietly count if flag_compound_consistency == 0
    local n0 = r(N)
    quietly count if missing(flag_compound_consistency)
    local nm = r(N)
    if `n1' == 3 & `n0' == 20 & `nm' == 7 {
        display "PASS flag_compound_consistency"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_compound_consistency: expected 1/0/missing 3/20/7, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_blank_consistency, exact
if _rc != 0 {
    display "FAIL flag_blank_consistency: the variable was not created"
}
else {
    quietly count if flag_blank_consistency == 1
    local n1 = r(N)
    quietly count if flag_blank_consistency == 0
    local n0 = r(N)
    quietly count if missing(flag_blank_consistency)
    local nm = r(N)
    if `n1' == 2 & `n0' == 24 & `nm' == 4 {
        display "PASS flag_blank_consistency"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_blank_consistency: expected 1/0/missing 2/24/4, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_negated_consistency, exact
if _rc != 0 {
    display "FAIL flag_negated_consistency: the variable was not created"
}
else {
    quietly count if flag_negated_consistency == 1
    local n1 = r(N)
    quietly count if flag_negated_consistency == 0
    local n0 = r(N)
    quietly count if missing(flag_negated_consistency)
    local nm = r(N)
    if `n1' == 3 & `n0' == 24 & `nm' == 3 {
        display "PASS flag_negated_consistency"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_negated_consistency: expected 1/0/missing 3/24/3, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_pair_duplicate_id, exact
if _rc != 0 {
    display "FAIL flag_pair_duplicate_id: the variable was not created"
}
else {
    quietly count if flag_pair_duplicate_id == 1
    local n1 = r(N)
    quietly count if flag_pair_duplicate_id == 0
    local n0 = r(N)
    quietly count if missing(flag_pair_duplicate_id)
    local nm = r(N)
    if `n1' == 2 & `n0' == 24 & `nm' == 4 {
        display "PASS flag_pair_duplicate_id"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_pair_duplicate_id: expected 1/0/missing 2/24/4, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_pair_missing_id, exact
if _rc != 0 {
    display "FAIL flag_pair_missing_id: the variable was not created"
}
else {
    quietly count if flag_pair_missing_id == 1
    local n1 = r(N)
    quietly count if flag_pair_missing_id == 0
    local n0 = r(N)
    quietly count if missing(flag_pair_missing_id)
    local nm = r(N)
    if `n1' == 4 & `n0' == 26 & `nm' == 0 {
        display "PASS flag_pair_missing_id"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_pair_missing_id: expected 1/0/missing 4/26/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_house_duplicate_id, exact
if _rc != 0 {
    display "FAIL flag_house_duplicate_id: the variable was not created"
}
else {
    quietly count if flag_house_duplicate_id == 1
    local n1 = r(N)
    quietly count if flag_house_duplicate_id == 0
    local n0 = r(N)
    quietly count if missing(flag_house_duplicate_id)
    local nm = r(N)
    if `n1' == 7 & `n0' == 21 & `nm' == 2 {
        display "PASS flag_house_duplicate_id"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_house_duplicate_id: expected 1/0/missing 7/21/2, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_house_missing_id, exact
if _rc != 0 {
    display "FAIL flag_house_missing_id: the variable was not created"
}
else {
    quietly count if flag_house_missing_id == 1
    local n1 = r(N)
    quietly count if flag_house_missing_id == 0
    local n0 = r(N)
    quietly count if missing(flag_house_missing_id)
    local nm = r(N)
    if `n1' == 2 & `n0' == 28 & `nm' == 0 {
        display "PASS flag_house_missing_id"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_house_missing_id: expected 1/0/missing 2/28/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_form_duplicate_id, exact
if _rc != 0 {
    display "FAIL flag_form_duplicate_id: the variable was not created"
}
else {
    quietly count if flag_form_duplicate_id == 1
    local n1 = r(N)
    quietly count if flag_form_duplicate_id == 0
    local n0 = r(N)
    quietly count if missing(flag_form_duplicate_id)
    local nm = r(N)
    if `n1' == 4 & `n0' == 22 & `nm' == 4 {
        display "PASS flag_form_duplicate_id"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_form_duplicate_id: expected 1/0/missing 4/22/4, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_form_missing_id, exact
if _rc != 0 {
    display "FAIL flag_form_missing_id: the variable was not created"
}
else {
    quietly count if flag_form_missing_id == 1
    local n1 = r(N)
    quietly count if flag_form_missing_id == 0
    local n0 = r(N)
    quietly count if missing(flag_form_missing_id)
    local nm = r(N)
    if `n1' == 4 & `n0' == 26 & `nm' == 0 {
        display "PASS flag_form_missing_id"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_form_missing_id: expected 1/0/missing 4/26/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_range_codes_range, exact
if _rc != 0 {
    display "FAIL flag_range_codes_range: the variable was not created"
}
else {
    quietly count if flag_range_codes_range == 1
    local n1 = r(N)
    quietly count if flag_range_codes_range == 0
    local n0 = r(N)
    quietly count if missing(flag_range_codes_range)
    local nm = r(N)
    if `n1' == 1 & `n0' == 25 & `nm' == 4 {
        display "PASS flag_range_codes_range"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_range_codes_range: expected 1/0/missing 1/25/4, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_recode_codes_range, exact
if _rc != 0 {
    display "FAIL flag_recode_codes_range: the variable was not created"
}
else {
    quietly count if flag_recode_codes_range == 1
    local n1 = r(N)
    quietly count if flag_recode_codes_range == 0
    local n0 = r(N)
    quietly count if missing(flag_recode_codes_range)
    local nm = r(N)
    if `n1' == 1 & `n0' == 25 & `nm' == 4 {
        display "PASS flag_recode_codes_range"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_recode_codes_range: expected 1/0/missing 1/25/4, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_household_monthly_inc_range, exact
if _rc != 0 {
    display "FAIL flag_household_monthly_inc_range: the variable was not created"
}
else {
    quietly count if flag_household_monthly_inc_range == 1
    local n1 = r(N)
    quietly count if flag_household_monthly_inc_range == 0
    local n0 = r(N)
    quietly count if missing(flag_household_monthly_inc_range)
    local nm = r(N)
    if `n1' == 2 & `n0' == 27 & `nm' == 1 {
        display "PASS flag_household_monthly_inc_range"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_household_monthly_inc_range: expected 1/0/missing 2/27/1, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_v19_outlier_tukey, exact
if _rc != 0 {
    display "FAIL flag_v19_outlier_tukey: the variable was not created"
}
else {
    quietly count if flag_v19_outlier_tukey == 1
    local n1 = r(N)
    quietly count if flag_v19_outlier_tukey == 0
    local n0 = r(N)
    quietly count if missing(flag_v19_outlier_tukey)
    local nm = r(N)
    if `n1' == 0 & `n0' == 0 & `nm' == 30 {
        display "PASS flag_v19_outlier_tukey"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_v19_outlier_tukey: expected 1/0/missing 0/0/30, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_v19_outlier_mad, exact
if _rc != 0 {
    display "FAIL flag_v19_outlier_mad: the variable was not created"
}
else {
    quietly count if flag_v19_outlier_mad == 1
    local n1 = r(N)
    quietly count if flag_v19_outlier_mad == 0
    local n0 = r(N)
    quietly count if missing(flag_v19_outlier_mad)
    local nm = r(N)
    if `n1' == 0 & `n0' == 0 & `nm' == 30 {
        display "PASS flag_v19_outlier_mad"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_v19_outlier_mad: expected 1/0/missing 0/0/30, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_v20_outlier_tukey, exact
if _rc != 0 {
    display "FAIL flag_v20_outlier_tukey: the variable was not created"
}
else {
    quietly count if flag_v20_outlier_tukey == 1
    local n1 = r(N)
    quietly count if flag_v20_outlier_tukey == 0
    local n0 = r(N)
    quietly count if missing(flag_v20_outlier_tukey)
    local nm = r(N)
    if `n1' == 1 & `n0' == 19 & `nm' == 10 {
        display "PASS flag_v20_outlier_tukey"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_v20_outlier_tukey: expected 1/0/missing 1/19/10, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_v20_outlier_mad, exact
if _rc != 0 {
    display "FAIL flag_v20_outlier_mad: the variable was not created"
}
else {
    quietly count if flag_v20_outlier_mad == 1
    local n1 = r(N)
    quietly count if flag_v20_outlier_mad == 0
    local n0 = r(N)
    quietly count if missing(flag_v20_outlier_mad)
    local nm = r(N)
    if `n1' == 1 & `n0' == 19 & `nm' == 10 {
        display "PASS flag_v20_outlier_mad"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_v20_outlier_mad: expected 1/0/missing 1/19/10, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_quarterly_farm_sales_tukey, exact
if _rc != 0 {
    display "FAIL flag_quarterly_farm_sales_tukey: the variable was not created"
}
else {
    quietly count if flag_quarterly_farm_sales_tukey == 1
    local n1 = r(N)
    quietly count if flag_quarterly_farm_sales_tukey == 0
    local n0 = r(N)
    quietly count if missing(flag_quarterly_farm_sales_tukey)
    local nm = r(N)
    if `n1' == 2 & `n0' == 28 & `nm' == 0 {
        display "PASS flag_quarterly_farm_sales_tukey"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_quarterly_farm_sales_tukey: expected 1/0/missing 2/28/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_quarterly_farm_sales_to_mad, exact
if _rc != 0 {
    display "FAIL flag_quarterly_farm_sales_to_mad: the variable was not created"
}
else {
    quietly count if flag_quarterly_farm_sales_to_mad == 1
    local n1 = r(N)
    quietly count if flag_quarterly_farm_sales_to_mad == 0
    local n0 = r(N)
    quietly count if missing(flag_quarterly_farm_sales_to_mad)
    local nm = r(N)
    if `n1' == 2 & `n0' == 28 & `nm' == 0 {
        display "PASS flag_quarterly_farm_sales_to_mad"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_quarterly_farm_sales_to_mad: expected 1/0/missing 2/28/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_vconst_outlier_tukey, exact
if _rc != 0 {
    display "FAIL flag_vconst_outlier_tukey: the variable was not created"
}
else {
    quietly count if flag_vconst_outlier_tukey == 1
    local n1 = r(N)
    quietly count if flag_vconst_outlier_tukey == 0
    local n0 = r(N)
    quietly count if missing(flag_vconst_outlier_tukey)
    local nm = r(N)
    if `n1' == 0 & `n0' == 0 & `nm' == 30 {
        display "PASS flag_vconst_outlier_tukey"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_vconst_outlier_tukey: expected 1/0/missing 0/0/30, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable flag_vconst_outlier_mad, exact
if _rc != 0 {
    display "FAIL flag_vconst_outlier_mad: the variable was not created"
}
else {
    quietly count if flag_vconst_outlier_mad == 1
    local n1 = r(N)
    quietly count if flag_vconst_outlier_mad == 0
    local n0 = r(N)
    quietly count if missing(flag_vconst_outlier_mad)
    local nm = r(N)
    if `n1' == 0 & `n0' == 0 & `nm' == 30 {
        display "PASS flag_vconst_outlier_mad"
        local passed = `passed' + 1
    }
    else {
        display "FAIL flag_vconst_outlier_mad: expected 1/0/missing 0/0/30, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable missing_form_code, exact
if _rc != 0 {
    display "FAIL missing_form_code: the variable was not created"
}
else {
    quietly count if missing_form_code == 1
    local n1 = r(N)
    quietly count if missing_form_code == 0
    local n0 = r(N)
    quietly count if missing(missing_form_code)
    local nm = r(N)
    if `n1' == 4 & `n0' == 26 & `nm' == 0 {
        display "PASS missing_form_code"
        local passed = `passed' + 1
    }
    else {
        display "FAIL missing_form_code: expected 1/0/missing 4/26/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable missing_district, exact
if _rc != 0 {
    display "FAIL missing_district: the variable was not created"
}
else {
    quietly count if missing_district == 1
    local n1 = r(N)
    quietly count if missing_district == 0
    local n0 = r(N)
    quietly count if missing(missing_district)
    local nm = r(N)
    if `n1' == 3 & `n0' == 27 & `nm' == 0 {
        display "PASS missing_district"
        local passed = `passed' + 1
    }
    else {
        display "FAIL missing_district: expected 1/0/missing 3/27/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable missing_hours, exact
if _rc != 0 {
    display "FAIL missing_hours: the variable was not created"
}
else {
    quietly count if missing_hours == 1
    local n1 = r(N)
    quietly count if missing_hours == 0
    local n0 = r(N)
    quietly count if missing(missing_hours)
    local nm = r(N)
    if `n1' == 6 & `n0' == 24 & `nm' == 0 {
        display "PASS missing_hours"
        local passed = `passed' + 1
    }
    else {
        display "FAIL missing_hours: expected 1/0/missing 6/24/0, found `n1'/`n0'/`nm'"
    }
}
capture confirm variable missing_age, exact
if _rc != 0 {
    display "FAIL missing_age: the variable was not created"
}
else {
    quietly count if missing_age == 1
    local n1 = r(N)
    quietly count if missing_age == 0
    local n0 = r(N)
    quietly count if missing(missing_age)
    local nm = r(N)
    if `n1' == 2 & `n0' == 28 & `nm' == 0 {
        display "PASS missing_age"
        local passed = `passed' + 1
    }
    else {
        display "FAIL missing_age: expected 1/0/missing 2/28/0, found `n1'/`n0'/`nm'"
    }
}
* The unparsed condition must give a review note and no flag.
capture confirm variable flag_note_consistency, exact
local noted = (_rc != 0)
if `passed' == 30 & `noted' {
    display "FINAL RESULT: PASS, 30 of 30 flags"
}
else {
    display "FINAL RESULT: FAIL, `passed' of 30 flags passed"
}
