export const RSCRIPT = process.env.RSCRIPT ?? 'Rscript'
export const PYTHON = process.env.PYTHON ?? 'python3'
export const PSPP = process.env.PSPP ?? 'pspp'

/** Text beyond ASCII needs a UTF-8 locale, which a container may not set. */
export const UTF8_ENV = { ...process.env, LC_ALL: 'C.UTF-8' }
