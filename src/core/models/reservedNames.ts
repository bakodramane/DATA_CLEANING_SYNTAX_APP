// Names that a dataset in these packages cannot hold. Scripts cannot work
// around them, so the user is warned instead.
const SPSS_RESERVED = new Set(
  'all and by eq ge gt le lt ne not or to with'.split(' '),
)
const STATA_RESERVED = new Set(
  '_all _b byte _coef _cons double float if in int long _n _pi _pred _rc _skip strl using with'.split(
    ' ',
  ),
)

export interface UnusableName {
  variable: string
  software: 'SPSS' | 'Stata'
}

export function unusableVariableNames(names: string[]): UnusableName[] {
  const lower = names.map((name) => name.toLowerCase())

  return names.flatMap((variable, index) => {
    const key = variable.toLowerCase()
    const spss =
      SPSS_RESERVED.has(key) ||
      variable.startsWith('_') ||
      variable.length > 64 ||
      // SPSS does not distinguish case.
      lower.indexOf(key) !== index
    const stata =
      STATA_RESERVED.has(variable) ||
      /^str\d+$/.test(variable) ||
      variable === '_N' ||
      variable.length > 32

    return [
      ...(spss ? [{ variable, software: 'SPSS' as const }] : []),
      ...(stata ? [{ variable, software: 'Stata' as const }] : []),
    ]
  })
}

export function unusableNameMessage({
  variable,
  software,
}: UnusableName): string {
  return `Variable name "${variable}" is reserved or invalid in ${software}: the data cannot hold it under this name. Rename it in the data and the dictionary before using the ${software} script.`
}
