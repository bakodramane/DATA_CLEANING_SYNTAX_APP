// The SPSS and Stata manual verification kit (verification/). The data and the
// expected counts are written by hand here; the checks come from the real
// renderers. Regenerate with:
//   UPDATE_VERIFICATION_KIT=1 npx vitest run tests/verification
import type { CleaningPlan, CleaningStep } from '../../src/core'
import { renderSpssScript } from '../../src/renderers/spss'
import { wrapSpssSyntax } from '../../src/renderers/spss/wrapLines'
import { renderStataDoFile } from '../../src/renderers/stata'
import { buildPlan, type Row } from '../exec/harness'

const GENERATED_AT = '2027-01-01T00:00:00.000Z'
const LONG_INCOME = 'household_monthly_income_amount'
const LONG_SALES = 'quarterly_farm_sales_total_lcu'

const districts = Array.from(
  { length: 12 },
  (_, i) => `D${String(i + 1).padStart(2, '0')}`,
)
const labelled = (values: string[]) =>
  values.map((value) => `${value}=${value}`).join('; ')

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
  'hh_id,Household,identifier,identifier,,,,,',
  'person_no,Person,identifier,identifier,,,,,',
  'form_code,Form code,string,identifier,,NK,,,',
  'age,Age,count,analysis,,999,0,120,',
  'score,Score,continuous,analysis,,,0,,',
  'region,Region,nominal,analysis,1=North; 2=Centre; 3=South,9,,,',
  `district,District,string,analysis,${labelled(districts)},NK,,,`,
  'employed,Employed,nominal,analysis,1=Yes; 2=No,9,,,',
  'hours,Hours,count,analysis,,-7,,,employed == 1',
  'pension,Pension,continuous,analysis,,,,,',
  'range_codes,Five codes,count,analysis,,95; 96; 97; 98; 99,0,90,',
  'recode_codes,Four codes,continuous,analysis,,-9; -7; 555; 999,0,100,',
  `${LONG_INCOME},Income,continuous,analysis,,,0,1000,`,
  'v19,Nineteen values,continuous,analysis,,,,,',
  'v20,Twenty values,continuous,analysis,,,,,',
  `${LONG_SALES},Thirty values,continuous,analysis,,,,,`,
  'vconst,No spread,continuous,analysis,,,,,',
].join('\n')

// Each of these records tests something; the other 18 are unremarkable.
// hh, person, form, age, score, region, district, employed, hours, pension,
// range_codes, recode_codes, income
type Case = Array<number | string | null>
const cases: Case[] = [
  [1, 1, 'A01', 30, 10, 1, 'D01', 1, 40, null, 10, 10, 100],
  [1, 1, 'A01', 130, -5, 2, 'D12', 2, null, 50, 95, -9, -1],
  [1, 2, 'A02', -1, null, 7, 'D13', 2, 20, null, 99, -7, 2000],
  [2, null, '', 999, 0, 9, 'NK', null, 20, 10, 97, 555, null],
  [2, null, '   ', null, 60, null, '', 9, 30, 10, 91, 999, 500],
  [null, 1, 'NK', 10, 70, 3, '   ', 1, null, null, 98, 101, 100],
  [null, null, 'NK', 10, -1, 1, 'D02', 2, -7, null, 10, 10, 200],
  [3, 1, 'B01', 12, 20, 2, 'D03', null, null, null, 10, 10, 200],
  [3, 2, 'B02', 14, 20, 1, 'D04', 1, 0, 30, 10, 10, 200],
  [4, 1, 'B03', 40, 20, 4, 'D05', 9, null, null, 10, 10, 200],
  [5, 1, 'B04', 15, 20, 2, 'D06', 1, null, 5, 10, 10, 200],
  [6, 1, 'B04', 8, 80, 1, 'Dxx', 2, 0, null, 10, 10, 200],
]
const usual = (i: number): Case => [
  101 + i,
  1,
  `C${i + 10}`,
  35,
  20,
  1,
  'D01',
  1,
  38,
  null,
  10,
  10,
  200,
]
const names = [
  'hh_id',
  'person_no',
  'form_code',
  'age',
  'score',
  'region',
  'district',
  'employed',
  'hours',
  'pension',
  'range_codes',
  'recode_codes',
  LONG_INCOME,
]

export const rows: Row[] = [
  ...cases,
  ...Array.from({ length: 30 - cases.length }, (_, i) => usual(i)),
].map((values, i) => ({
  ...Object.fromEntries(names.map((name, column) => [name, values[column]])),
  // 10 to 27 and 900; 10 to 28 and 900.
  v19: i < 18 ? 10 + i : i === 18 ? 900 : null,
  v20: i < 19 ? 10 + i : i === 19 ? 900 : null,
  // 1 to 28, 200 and -200, in no particular order.
  [LONG_SALES]: i === 4 ? 200 : i === 11 ? -200 : ((i * 7) % 30) + 1,
  vconst: i === 3 ? 500 : 7,
}))

// ((i * 7) % 30) + 1 gives 1 to 30 once each; the two values it would give at
// records 5 and 12 (29 and 18) are replaced, so 30 takes the place of 18.
const salesValues = rows.map((row) => row[LONG_SALES] as number)
rows[salesValues.indexOf(30)][LONG_SALES] = 18

export interface Expected {
  flag: string
  one: number
  zero: number
  missing: number
}

const expected = (
  flag: string,
  one: number,
  zero: number,
  missing: number,
): Expected => ({ flag, one, zero, missing })

/** Counted by hand from the records above. */
export const expectedCounts: Expected[] = [
  expected('flag_age_range', 2, 26, 2),
  expected('flag_score_range', 2, 27, 1),
  expected('flag_region_domain', 2, 26, 2),
  expected('flag_district_domain', 2, 25, 3),
  expected('flag_hours_skip_pattern', 2, 24, 4),
  expected('flag_pension_structural_missing', 2, 24, 4),
  expected('flag_compound_consistency', 3, 20, 7),
  expected('flag_blank_consistency', 2, 24, 4),
  expected('flag_negated_consistency', 3, 24, 3),
  expected('flag_pair_duplicate_id', 2, 24, 4),
  expected('flag_pair_missing_id', 4, 26, 0),
  expected('flag_house_duplicate_id', 7, 21, 2),
  expected('flag_house_missing_id', 2, 28, 0),
  expected('flag_form_duplicate_id', 4, 22, 4),
  expected('flag_form_missing_id', 4, 26, 0),
  expected('flag_range_codes_range', 1, 25, 4),
  expected('flag_recode_codes_range', 1, 25, 4),
  expected('flag_household_monthly_inc_range', 2, 27, 1),
  expected('flag_v19_outlier_tukey', 0, 0, 30),
  expected('flag_v19_outlier_mad', 0, 0, 30),
  expected('flag_v20_outlier_tukey', 1, 19, 10),
  expected('flag_v20_outlier_mad', 1, 19, 10),
  expected('flag_quarterly_farm_sales_tukey', 2, 28, 0),
  expected('flag_quarterly_farm_sales_to_mad', 2, 28, 0),
  expected('flag_vconst_outlier_tukey', 0, 0, 30),
  expected('flag_vconst_outlier_mad', 0, 0, 30),
  expected('missing_form_code', 4, 26, 0),
  expected('missing_district', 3, 27, 0),
  expected('missing_hours', 6, 24, 0),
  expected('missing_age', 2, 28, 0),
]

/** The condition that must give a review note and no flag. */
export const NOTE_STEP = 'note'

export function buildKitPlan(): CleaningPlan {
  const base = buildPlan(dictionary)
  const step = (
    id: string,
    type: CleaningStep['type'],
    variables: string[],
    parameters: CleaningStep['parameters'] = {},
  ): CleaningStep => ({
    ...base.steps[0],
    id,
    type,
    variables,
    parameters,
    rationale: `Verification check ${id}.`,
  })
  const all = base.variables.map(({ name }) => name)
  const outliers = ['v19', 'v20', LONG_SALES, 'vconst']

  return {
    ...base,
    steps: [
      ...base.steps.filter(({ type }) =>
        ['variable_label', 'value_label', 'missing_value_declaration'].includes(
          type,
        ),
      ),
      step('age', 'range_check', ['age']),
      step('score', 'range_check', ['score']),
      step('domains', 'domain_check', ['region', 'district']),
      step('hours', 'skip_pattern_check', ['hours', 'employed']),
      step('pension', 'structural_missing_check', ['pension', 'employed'], {
        condition: 'employed == 1',
      }),
      step('compound', 'consistency_check', all, {
        condition: 'age < 15 and (employed == 1 or hours > 0)',
      }),
      step('blank', 'consistency_check', all, {
        condition: 'hours missing and employed == 1',
      }),
      step('negated', 'consistency_check', all, {
        condition: 'not (age >= 15 or score > 50) and region in (1, 2)',
      }),
      step(NOTE_STEP, 'consistency_check', all, {
        condition: 'Ask if respondent is employed',
      }),
      step('pair', 'duplicate_id_check', ['hh_id', 'person_no']),
      step('house', 'duplicate_id_check', ['hh_id']),
      step('form', 'duplicate_id_check', ['form_code']),
      step('codes', 'range_check', ['range_codes', 'recode_codes']),
      step('income', 'range_check', [LONG_INCOME]),
      step('tukey', 'outlier_flag', outliers, { method: 'tukey' }),
      step('mad', 'outlier_flag', outliers, { method: 'mad' }),
      step(
        'indicators',
        'missingness_diagnosis',
        ['form_code', 'district', 'hours', 'age'],
        { createIndicators: true },
      ),
    ],
  }
}

const textColumns = ['form_code', 'district']

function dataCsv(): string {
  const columns = Object.keys(rows[0])
  const cell = (value: Row[string]) =>
    value === null ? '' : typeof value === 'number' ? value : `"${value}"`

  return [
    columns.join(','),
    ...rows.map((row) => columns.map((name) => cell(row[name])).join(',')),
    '',
  ].join('\n')
}

function countsCsv(): string {
  return [
    'flag,expected_1,expected_0,expected_missing',
    ...expectedCounts.map(({ flag, one, zero, missing }) =>
      [flag, one, zero, missing].join(','),
    ),
    '',
  ].join('\n')
}

function spssKit(plan: CleaningPlan): string {
  const script = renderSpssScript(plan, { generatedAt: GENERATED_AT }).content
  const columns = Object.keys(rows[0])
  const checks = expectedCounts.flatMap((row) => {
    const { flag } = row
    const counts = `${row.one}/${row.zero}/${row.missing}`

    return [
      'COMPUTE kit_is1 = 0.',
      'COMPUTE kit_is0 = 0.',
      `IF (${flag} = 1) kit_is1 = 1.`,
      `IF (${flag} = 0) kit_is0 = 1.`,
      `COMPUTE kit_ism = MISSING(${flag}).`,
      'EXECUTE.',
      'AGGREGATE OUTFILE=* MODE=ADDVARIABLES /BREAK=kit_group /kit_n1=SUM(kit_is1) /kit_n0=SUM(kit_is0) /kit_nm=SUM(kit_ism).',
      `IF (kit_n1 = ${row.one} AND kit_n0 = ${row.zero} AND kit_nm = ${row.missing}) kit_passed = kit_passed + 1.`,
      `DO IF ($CASENUM = 1 AND kit_n1 = ${row.one} AND kit_n0 = ${row.zero} AND kit_nm = ${row.missing}).`,
      `  PRINT /"PASS ${flag}".`,
      'ELSE IF ($CASENUM = 1).',
      `  PRINT /"FAIL ${flag}: expected 1/0/missing ${counts}, found " kit_n1 kit_n0 kit_nm.`,
      'END IF.',
      'EXECUTE.',
      'DELETE VARIABLES kit_is1 kit_is0 kit_ism kit_n1 kit_n0 kit_nm.',
    ]
  })
  const total = expectedCounts.length
  const content = [
    '* Verification kit for IBM SPSS Statistics v18. Generated file: do not edit.',
    '* See README.md. This syntax has not been run in IBM SPSS.',
    '* Set the folder that holds this kit. It is the only path to set.',
    'CD "C:\\path\\to\\verification".',
    `GET DATA /TYPE=TXT /FILE="verification.csv" /FIRSTCASE=2 /ARRANGEMENT=DELIMITED /DELIMITERS="," /QUALIFIER='"' /VARIABLES=${columns.map((name) => `${name} ${textColumns.includes(name) ? 'A10' : 'F12.0'}`).join(' ')}.`,
    'EXECUTE.',
    '',
    script,
    '* Verification: compare each flag with the expected counts.',
    'COMPUTE kit_group = 1.',
    'COMPUTE kit_passed = 0.',
    'EXECUTE.',
    ...checks,
    `DO IF ($CASENUM = 1 AND kit_passed = ${total}).`,
    `  PRINT /"FINAL RESULT: PASS, ${total} of ${total} flags".`,
    'ELSE IF ($CASENUM = 1).',
    `  PRINT /"FINAL RESULT: FAIL, flags that passed out of ${total}: " kit_passed.`,
    'END IF.',
    'EXECUTE.',
    '',
  ].join('\n')

  return wrapSpssSyntax(content)
}

function stataKit(plan: CleaningPlan): string {
  const script = renderStataDoFile(plan, { generatedAt: GENERATED_AT }).content
  const columns = Object.keys(rows[0])
  const strings = textColumns.map((name) => columns.indexOf(name) + 1).join(' ')
  const checks = expectedCounts.flatMap((row) => {
    const { flag } = row
    const counts = `${row.one}/${row.zero}/${row.missing}`

    return [
      `capture confirm variable ${flag}, exact`,
      'if _rc != 0 {',
      `    display "FAIL ${flag}: the variable was not created"`,
      '}',
      'else {',
      `    quietly count if ${flag} == 1`,
      '    local n1 = r(N)',
      `    quietly count if ${flag} == 0`,
      '    local n0 = r(N)',
      `    quietly count if missing(${flag})`,
      '    local nm = r(N)',
      `    if \`n1' == ${row.one} & \`n0' == ${row.zero} & \`nm' == ${row.missing} {`,
      `        display "PASS ${flag}"`,
      "        local passed = `passed' + 1",
      '    }',
      '    else {',
      `        display "FAIL ${flag}: expected 1/0/missing ${counts}, found \`n1'/\`n0'/\`nm'"`,
      '    }',
      '}',
    ]
  })
  const total = expectedCounts.length

  return [
    '* Verification kit for Stata v14. Generated file: do not edit.',
    '* See README.md. This do-file has not been run in Stata.',
    'clear all',
    'set more off',
    '* Set the folder that holds this kit. It is the only path to set.',
    'cd "C:/path/to/verification"',
    `import delimited using "verification.csv", delimiters(",") varnames(1) case(preserve) stringcols(${strings}) clear`,
    '',
    script,
    '* Verification: compare each flag with the expected counts.',
    'local passed = 0',
    ...checks,
    '* The unparsed condition must give a review note and no flag.',
    `capture confirm variable flag_${NOTE_STEP}_consistency, exact`,
    'local noted = (_rc != 0)',
    `if \`passed' == ${total} & \`noted' {`,
    `    display "FINAL RESULT: PASS, ${total} of ${total} flags"`,
    '}',
    'else {',
    `    display "FINAL RESULT: FAIL, \`passed' of ${total} flags passed"`,
    '}',
    '',
  ].join('\n')
}

/** Every generated file of the kit, by name. */
export function buildKit(): Record<string, string> {
  const plan = buildKitPlan()
  return {
    'verification.csv': dataCsv(),
    'expected-counts.csv': countsCsv(),
    'run-spss.sps': spssKit(plan),
    'run-stata.do': stataKit(plan),
  }
}
