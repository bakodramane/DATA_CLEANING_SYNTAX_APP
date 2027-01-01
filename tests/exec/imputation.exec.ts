import { describe, expect, it } from 'vitest'
import type { CleaningPlan } from '../../src/core'
import { buildPlan, runScript, type Row } from './harness'

const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,valid_max,skip_pattern',
  'person_id,Person identifier,identifier,identifier,,,,,',
  'stratum_code,Stratum,nominal,stratum,1=Urban; 2=Rural,,,,',
  'psu_code,Primary sampling unit,nominal,psu,1=A; 2=B; 3=C,,,,',
  'person_weight,Weight,weight,weight,,,0,,',
  'sex,Sex,nominal,analysis,1=Male; 2=Female,9=Not stated,,,',
  'urban,Urban,binary,analysis,0=No; 1=Yes,,,,',
  'education,Education,ordinal,analysis,1=Low; 2=Middle; 3=High,,,,',
  'age,Age,count,analysis,,,0,120,',
  'income,Income,continuous,analysis,,-99=Refused,0,,',
].join('\n')

// 60 synthetic records, with blanks in every analysis and design variable.
const rows: Row[] = Array.from({ length: 60 }, (_, i) => {
  const blankAt = (offset: number, value: number) =>
    i % 11 === offset ? null : value

  return {
    person_id: blankAt(10, i + 1),
    stratum_code: blankAt(9, 1 + (i % 2)),
    psu_code: blankAt(8, 1 + (i % 3)),
    person_weight: 1 + ((i * 7) % 13) / 10,
    sex: i === 0 ? 9 : blankAt(1, 1 + ((i * 3) % 7 > 3 ? 1 : 0)),
    urban: blankAt(2, (i * 5) % 9 > 4 ? 1 : 0),
    education: blankAt(3, 1 + ((i * 7) % 3)),
    age: blankAt(4, 20 + ((i * 17) % 45)),
    income: i === 5 ? -99 : blankAt(6, 100 + ((i * 37) % 900)),
  }
})

// Fails if the script changed anything beyond declaring documented codes.
const probe = `
imputed <- names(mice_methods)[mice_methods != ""]
cat("PROBE imputed", sort(imputed), "\\n")
# Each block keeps its own output; mice_methods is that of the last one.
blocks <- length(ls(pattern = "^completed_data_example"))
last <- paste0("completed_data_example", if (blocks > 1) paste0("_", blocks))
cat("PROBE left", sum(is.na(get(last)[imputed])), "\\n")
for (v in c("sex", "urban", "education", "age", "income"))
  cat("PROBE class", v, class(imputation_data[[v]])[1], class(data[[v]])[1], "\\n")
# Declared codes become NA; every other value must be as it was read.
expected <- original_data
expected$sex[expected$sex %in% 9] <- NA
expected$income[expected$income %in% -99] <- NA
for (v in names(original_data))
  if (!isTRUE(all.equal(as.numeric(unclass(data[[v]])), as.numeric(expected[[v]]))))
    cat("PROBE altered", v, "\\n")
cat("PROBE labelled", inherits(data$sex, "haven_labelled"), "\\n")
`

async function runProbe(plan: CleaningPlan) {
  const result = await runScript('r', { plan, rows, rProbe: probe })

  expect(result.ok ? '' : result.error).toBe('')

  return (result.ok ? result.output : '')
    .split('\n')
    .filter((line) => line.startsWith('PROBE '))
    .map((line) => line.trim().slice('PROBE '.length))
}

const classes = [
  'class sex factor haven_labelled',
  'class urban factor haven_labelled',
  'class education ordered haven_labelled',
  'class age integer integer',
  'class income numeric numeric',
  'labelled TRUE',
]

describe('R imputation example with labelled variables', () => {
  it('runs on the wizard plan and keeps the data as it was', async () => {
    const plan = buildPlan(dictionary, 'analysis_ready_imputation')

    expect(await runProbe(plan)).toEqual([
      'imputed income',
      'left 0',
      ...classes,
    ])
  })

  // The wizard writes one mice() block per variable, so the probe above sees
  // only the last one. One step over all variables shows which are imputed.
  it('imputes categorical variables and never identifiers or design variables', async () => {
    const plan = buildPlan(dictionary, 'analysis_ready_imputation')
    const step = plan.steps.find(({ type }) => type === 'imputation')!
    // Placed last, so that every declared code is already NA.
    plan.steps = [
      ...plan.steps.filter(({ type }) => type !== 'imputation'),
      step,
    ]
    step.variables = [
      'person_id',
      'person_weight',
      'stratum_code',
      'psu_code',
      'sex',
      'urban',
      'education',
      'age',
      'income',
    ]

    expect(await runProbe(plan)).toEqual([
      'imputed age education income sex urban',
      'left 0',
      ...classes,
    ])
  })
})
