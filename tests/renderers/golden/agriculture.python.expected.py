# =============================================================================
# Survey Microdata Cleaning Syntax
# Generated target: Python script
# Generation timestamp: 2026-05-30T12:00:00.000Z
# Cleaning Plan: Agriculture renderer golden plan
# Cleaning Plan ID: agriculture-golden-plan
# Cleaning Plan version: 0.4.1-renderer-fixture
# Version assumption: pandas/numpy plus scikit-learn for practical imputation
# Assumptions:
# - Fixture contains metadata and Cleaning Plan steps only; it contains no survey microdata.
# - Generated syntax must be reviewed before production use and is never executed by the app.
# WARNING: Review this generated syntax before production use
# No records are deleted and validation checks write flag variables
# =============================================================================

# Required packages:
# pip install pandas numpy scikit-learn statsmodels
import numpy as np
import pandas as pd
from sklearn.experimental import enable_iterative_imputer  # noqa: F401
from sklearn.impute import IterativeImputer

# Expected input: a pandas DataFrame named data.

# Flag values: 1 = breach, 0 = pass, missing = the record cannot be assessed.
# Count breaches with == 1. The denominator is the records whose flag is not missing.
# Missingness indicators and missing-identifier flags are always 1 or 0.
# Skip and structural checks do not test whether a value is blank although required.

# Output names created by this script (name: step; source variables):
# - flag_parcel_area_range: ag_non_negative_ranges; parcel_area
# - flag_livestock_count_range: ag_non_negative_ranges; livestock_count
# - flag_production_qty_range: ag_non_negative_ranges; production_qty
# - flag_sales_value_range: ag_non_negative_ranges; sales_value
# - flag_crop_code_domain: ag_categorical_domains; crop_code
# - flag_irrigation_status_domain: ag_categorical_domains; irrigation_status
# - flag_holding_id_dupid: ag_duplicate_holding; holding_id
# - flag_holding_id_misid: ag_duplicate_holding; holding_id
# - dupkey_holding_id: ag_duplicate_holding; holding_id
# - flag_ag_sales_consistenc_consist: ag_sales_consistency; sales_value, production_qty
# - production_qty_median: ag_production_outlier; production_qty
# - production_qty_mad: ag_production_outlier; production_qty
# - production_qty_values: ag_production_outlier; production_qty
# - production_qty_n_valid: ag_production_outlier; production_qty
# - production_qty_mad_ok: ag_production_outlier; production_qty
# - flag_production_qty_outlier_mad: ag_production_outlier; production_qty
# - sales_value_median: ag_production_outlier; sales_value
# - sales_value_mad: ag_production_outlier; sales_value
# - sales_value_values: ag_production_outlier; sales_value
# - sales_value_n_valid: ag_production_outlier; sales_value
# - sales_value_mad_ok: ag_production_outlier; sales_value
# - flag_sales_value_outlier_mad: ag_production_outlier; sales_value
# - missing_parcel_area: ag_missingness; parcel_area
# - missing_crop_code: ag_missingness; crop_code
# - missing_production_qty: ag_missingness; production_qty
# - missing_sales_value: ag_missingness; sales_value
# - completed_data_example: ag_production_imputation; production_qty, crop_code
# - data_for_imputation: temporary object
# - imputation_variables: temporary object
# - imputed_array: temporary object
# - imputer: temporary object
# - missing_summary: temporary object
# - summary_report_variables: temporary object
# - value_labels: temporary object
# - variable_labels: temporary object
# - is_blank: temporary object
# - make_flag: temporary object
# Columns in your data that are not in the dictionary cannot be checked for name clashes.

# Empty and space-only text counts as missing.
def is_blank(series):
    blank = series.isna()
    if not pd.api.types.is_numeric_dtype(series):
        blank = blank | series.astype(str).str.strip().eq("")
    return blank

def make_flag(breach, unassessed=None):
    flag = pd.Series(0, index=breach.index, dtype="Int8")
    if unassessed is not None:
        flag[unassessed] = pd.NA
    flag[breach] = 1
    return flag

# -----------------------------------------------------------------------------
# Step ID: ag_variable_labels
# Step type: variable_label
# Variables: holding_id, parcel_area, crop_code, livestock_count, irrigation_status, production_qty, sales_value
# Rationale: Preserve agricultural survey labels.
# Citation: DE_WAAL_2011
# Review requirement: Automatic step
# -----------------------------------------------------------------------------
# pandas does not preserve SPSS/Stata-style variable labels natively; labels are stored in a dictionary.
variable_labels = globals().get("variable_labels", {})
variable_labels.update({
    "holding_id": "Agricultural holding identifier",
    "parcel_area": "Parcel area in hectares",
    "crop_code": "Main crop code",
    "livestock_count": "Number of livestock owned",
    "irrigation_status": "Parcel uses irrigation",
    "production_qty": "Production quantity harvested",
    "sales_value": "Value of crop sales",
})

# -----------------------------------------------------------------------------
# Step ID: ag_value_labels
# Step type: value_label
# Variables: crop_code, irrigation_status
# Rationale: Preserve categorical agricultural codes.
# Citation: DE_WAAL_2011
# Review requirement: Automatic step
# -----------------------------------------------------------------------------
# pandas category/value labels are stored here as metadata dictionaries for analyst review.
value_labels = globals().get("value_labels", {})
value_labels.update({
    "crop_code": {
        1: "Maize",
        2: "Rice",
        3: "Sorghum",
    },
    "irrigation_status": {
        0: "No",
        1: "Yes",
    },
})

# -----------------------------------------------------------------------------
# Step ID: ag_missing_codes
# Step type: missing_value_declaration
# Variables: crop_code, production_qty, sales_value
# Rationale: Declare agricultural nonresponse codes.
# Citation: DE_WAAL_2011
# Review requirement: Requires user review
# -----------------------------------------------------------------------------
# Declared missing codes for crop_code: 99
# These are recoded to np.nan for Python analysis. Review before running.
data["crop_code"] = data["crop_code"].replace([99], np.nan)
# Declared missing codes for production_qty: -99
# These are recoded to np.nan for Python analysis. Review before running.
data["production_qty"] = data["production_qty"].replace([-99], np.nan)
# Declared missing codes for sales_value: -99
# These are recoded to np.nan for Python analysis. Review before running.
data["sales_value"] = data["sales_value"].replace([-99], np.nan)

# -----------------------------------------------------------------------------
# Step ID: ag_non_negative_ranges
# Step type: range_check
# Variables: parcel_area, livestock_count, production_qty, sales_value
# Rationale: Flag negative agricultural quantities or values.
# Citation: DE_WAAL_2011
# Review requirement: Requires user review
# -----------------------------------------------------------------------------
data["flag_parcel_area_range"] = make_flag(
    (~is_blank(data["parcel_area"])) & (data["parcel_area"] < 0),
    is_blank(data["parcel_area"]),
)
data["flag_livestock_count_range"] = make_flag(
    (~is_blank(data["livestock_count"])) & (data["livestock_count"] < 0),
    is_blank(data["livestock_count"]),
)
data["flag_production_qty_range"] = make_flag(
    (~is_blank(data["production_qty"])) & (data["production_qty"] < 0),
    is_blank(data["production_qty"]),
)
data["flag_sales_value_range"] = make_flag(
    (~is_blank(data["sales_value"])) & (data["sales_value"] < 0),
    is_blank(data["sales_value"]),
)

# -----------------------------------------------------------------------------
# Step ID: ag_categorical_domains
# Step type: domain_check
# Variables: crop_code, irrigation_status
# Rationale: Flag crop and irrigation codes outside documented domains.
# Citation: DE_WAAL_2011
# Review requirement: Requires user review
# -----------------------------------------------------------------------------
data["flag_crop_code_domain"] = make_flag(
    (~is_blank(data["crop_code"])) & (~data["crop_code"].isin([1, 2, 3, 99])),
    is_blank(data["crop_code"]),
)
data["flag_irrigation_status_domain"] = make_flag(
    (~is_blank(data["irrigation_status"])) & (~data["irrigation_status"].isin([0, 1])),
    is_blank(data["irrigation_status"]),
)

# -----------------------------------------------------------------------------
# Step ID: ag_duplicate_holding
# Step type: duplicate_id_check
# Variables: holding_id
# Rationale: Flag duplicate holding identifiers.
# Citation: DE_WAAL_2011
# Review requirement: Requires user review
# -----------------------------------------------------------------------------
# Duplicate identifier checks tag records; no records are deleted.
data["flag_holding_id_misid"] = make_flag(
    is_blank(data["holding_id"]),
)
dupkey_holding_id = ["holding_id"]
data["flag_holding_id_dupid"] = make_flag(
    data.duplicated(subset=dupkey_holding_id, keep=False) & ~(is_blank(data["holding_id"])),
    is_blank(data["holding_id"]),
)

# -----------------------------------------------------------------------------
# Step ID: ag_sales_consistency
# Step type: consistency_check
# Variables: sales_value, production_qty
# Rationale: Flag positive sales when no production quantity is reported.
# Citation: DE_WAAL_2011
# Review requirement: Requires user review
# -----------------------------------------------------------------------------
# WARNING: Python consistency checks are rendered only when the Cleaning Plan supplies a simple flag condition.
# Flag condition: sales_value > 0 && production_qty <= 0
data["flag_ag_sales_consistenc_consist"] = make_flag(
    ((~is_blank(data["sales_value"])) & (data["sales_value"] > 0)) & ((~is_blank(data["production_qty"])) & (data["production_qty"] <= 0)),
    (is_blank(data["sales_value"])) | (is_blank(data["production_qty"])),
)

# -----------------------------------------------------------------------------
# Step ID: ag_production_outlier
# Step type: outlier_flag
# Variables: production_qty, sales_value
# Rationale: Flag unusual production and sales values for review.
# Citation: DE_WAAL_2011
# Review requirement: Requires user review
# -----------------------------------------------------------------------------
# Outliers of production_qty need at least 20 valid values and a spread above zero.
production_qty_values = pd.to_numeric(data["production_qty"].mask(is_blank(data["production_qty"])))
production_qty_n_valid = int(production_qty_values.count())
production_qty_median = production_qty_values.median()
production_qty_mad = (production_qty_values - production_qty_median).abs().median() * 1.4826
production_qty_mad_ok = bool(production_qty_n_valid >= 20 and production_qty_mad > 0)
if not production_qty_mad_ok:
    print("Outliers of production_qty not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record.")
data["flag_production_qty_outlier_mad"] = make_flag(
    production_qty_mad_ok & production_qty_values.notna() & ((production_qty_values - production_qty_median).abs() / production_qty_mad > 3.5),
    production_qty_values.isna() | (not production_qty_mad_ok),
)
# Outliers of sales_value need at least 20 valid values and a spread above zero.
sales_value_values = pd.to_numeric(data["sales_value"].mask(is_blank(data["sales_value"])))
sales_value_n_valid = int(sales_value_values.count())
sales_value_median = sales_value_values.median()
sales_value_mad = (sales_value_values - sales_value_median).abs().median() * 1.4826
sales_value_mad_ok = bool(sales_value_n_valid >= 20 and sales_value_mad > 0)
if not sales_value_mad_ok:
    print("Outliers of sales_value not assessed: fewer than 20 valid values or zero spread. The flag is missing for every record.")
data["flag_sales_value_outlier_mad"] = make_flag(
    sales_value_mad_ok & sales_value_values.notna() & ((sales_value_values - sales_value_median).abs() / sales_value_mad > 3.5),
    sales_value_values.isna() | (not sales_value_mad_ok),
)

# -----------------------------------------------------------------------------
# Step ID: ag_missingness
# Step type: missingness_diagnosis
# Variables: parcel_area, crop_code, production_qty, sales_value
# Rationale: Summarise missing agricultural metadata before treatment.
# Citation: DE_WAAL_2011
# Review requirement: Automatic step
# -----------------------------------------------------------------------------
missing_summary = pd.DataFrame({"n_missing": {
    "parcel_area": int((is_blank(data["parcel_area"])).sum()),
    "crop_code": int((is_blank(data["crop_code"])).sum()),
    "production_qty": int((is_blank(data["production_qty"])).sum()),
    "sales_value": int((is_blank(data["sales_value"])).sum()),
}})
missing_summary["pct_missing"] = missing_summary["n_missing"] / len(data) * 100
print(missing_summary)
data["missing_parcel_area"] = make_flag(
    is_blank(data["parcel_area"]),
)
data["missing_crop_code"] = make_flag(
    is_blank(data["crop_code"]),
)
data["missing_production_qty"] = make_flag(
    is_blank(data["production_qty"]),
)
data["missing_sales_value"] = make_flag(
    is_blank(data["sales_value"]),
)

# -----------------------------------------------------------------------------
# Step ID: ag_production_imputation
# Step type: imputation
# Variables: production_qty, crop_code
# Rationale: Review production and crop-code imputation with method warnings.
# Citation: RUBIN_1987
# Review requirement: Requires user review
# -----------------------------------------------------------------------------
# WARNING: IterativeImputer is experimental in scikit-learn and must be reviewed before production use.
# A single completed Python dataset is not equivalent to full Rubin-style multiple-imputation inference.
# Use statsmodels or a specialised workflow when analysis pooling is required.
# Identifier variables and structural missing values are excluded from imputation examples.
# WARNING: Categorical variable "crop_code" is included in a numeric IterativeImputer example; review encoding and model fit before production use.
imputation_variables = ["production_qty", "crop_code", "parcel_area", "livestock_count", "irrigation_status"]
data_for_imputation = data[imputation_variables].copy()
imputer = IterativeImputer(random_state=12345, max_iter=10, sample_posterior=True)
imputed_array = imputer.fit_transform(data_for_imputation)
completed_data_example = data.copy()
completed_data_example[imputation_variables] = imputed_array

# Pooling guidance: fit models separately across multiple imputations and pool estimates.
# Do not treat completed_data_example as full multiple-imputation inference.

# -----------------------------------------------------------------------------
# Step ID: ag_audit_log
# Step type: audit_log
# Variables: holding_id, parcel_area, crop_code, production_qty
# Rationale: Document agricultural flag review.
# Citation: DE_WAAL_2011
# Review requirement: Automatic step
# -----------------------------------------------------------------------------
# WARNING: Python audit-log support is partial: this section documents review guidance but does not create a separate audit table.
# Review generated flag_* variables and preserve reviewer decisions outside the source variables.

# -----------------------------------------------------------------------------
# Step ID: ag_summary_report
# Step type: summary_report
# Variables: parcel_area, crop_code, production_qty, sales_value
# Rationale: Produce a basic agricultural summary section.
# Citation: DE_WAAL_2011
# Review requirement: Automatic step
# -----------------------------------------------------------------------------
# WARNING: Python summary-report support is partial: basic summaries are emitted for review, not a publication-ready report.
summary_report_variables = ["parcel_area", "crop_code", "production_qty", "sales_value"]
print(data[summary_report_variables].describe(include="all"))
print(data[summary_report_variables].isna().sum())
