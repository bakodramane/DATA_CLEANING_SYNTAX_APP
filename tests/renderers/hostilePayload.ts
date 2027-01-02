// Text that each of the four languages could take for something else.
export const MARK = 'INJECTED'

export const PAYLOADS = [
  `a $${MARK} \${${MARK}} b`,
  `\`${MARK}' \`=${MARK}' \`"${MARK}"' '"${MARK}`,
  `"${MARK}" d'${MARK} ""${MARK}"" '${MARK}'`,
  `// ${MARK} /* ${MARK} */ ${MARK} ///`,
  `${MARK}\n${MARK}\r\n${MARK}\r${MARK}\u2028${MARK}`,
  `# ${MARK}; stop("${MARK}") * ${MARK}.`,
  `${MARK} ends with a backslash \\`,
  `${MARK} é 𝒜 ${'long '.repeat(40)}${MARK}.`,
]
