// Synthetic Stata DTA metadata, built in memory. It holds no records.
export function createSyntheticTaggedStataDta(
  options: {
    variableNames?: string[]
    valueLabelNames?: string[]
    valueLabelsText?: string
  } = {},
): Uint8Array {
  const variableNames = (
    options.variableNames ?? ['household_id', 'age', 'sex']
  ).map((name) => fixedText(name, 33))
  const variableLabels = [
    fixedText('Household identifier', 81),
    fixedText('Age in completed years', 81),
    fixedText('Respondent sex', 81),
  ]
  const formats = [
    fixedText('%12s', 49),
    fixedText('%8.0g', 49),
    fixedText('%8.0g', 49),
  ]
  const valueLabelNames = (options.valueLabelNames ?? ['', '', 'sex_lbl']).map(
    (name) => fixedText(name, 33),
  )

  return concatBytes([
    ascii('<stata_dta>'),
    tagText('release', '118'),
    tagText('byteorder', 'LSF'),
    tagBytes('K', uint16(3)),
    tagBytes('N', uint32(0)),
    tagText('label', 'Synthetic household metadata'),
    tagText('timestamp', '02 Jun 2026 12:00'),
    tagBytes('map', new Uint8Array()),
    tagBytes(
      'variable_types',
      concatBytes([uint16(12), uint16(65529), uint16(65530)]),
    ),
    tagBytes('varnames', concatBytes(variableNames)),
    tagBytes(
      'sortlist',
      concatBytes([uint16(0), uint16(0), uint16(0), uint16(0)]),
    ),
    tagBytes('formats', concatBytes(formats)),
    tagBytes('value_label_names', concatBytes(valueLabelNames)),
    tagBytes('variable_labels', concatBytes(variableLabels)),
    tagText('characteristics', ''),
    tagBytes('data', new Uint8Array()),
    tagBytes('strls', new Uint8Array()),
    tagBytes('value_labels', ascii(options.valueLabelsText ?? '')),
    ascii('</stata_dta>'),
  ])
}

export function tagText(name: string, text: string): Uint8Array {
  return tagBytes(name, ascii(text))
}

export function tagBytes(name: string, bytes: Uint8Array): Uint8Array {
  return concatBytes([ascii(`<${name}>`), bytes, ascii(`</${name}>`)])
}

function fixedText(value: string, width: number): Uint8Array {
  const bytes = new Uint8Array(width)
  ascii(value)
    .slice(0, width - 1)
    .forEach((byte, index) => {
      bytes[index] = byte
    })
  return bytes
}

export function uint16(value: number): Uint8Array {
  const bytes = new Uint8Array(2)
  new DataView(bytes.buffer).setUint16(0, value, true)
  return bytes
}

export function uint32(value: number): Uint8Array {
  const bytes = new Uint8Array(4)
  new DataView(bytes.buffer).setUint32(0, value, true)
  return bytes
}

export function ascii(value: string): Uint8Array {
  return Uint8Array.from(
    Array.from(value).map((character) => character.charCodeAt(0)),
  )
}

export function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const bytes = new Uint8Array(
    chunks.reduce((total, chunk) => total + chunk.length, 0),
  )
  let offset = 0

  chunks.forEach((chunk) => {
    bytes.set(chunk, offset)
    offset += chunk.length
  })

  return bytes
}
