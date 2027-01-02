import type { Plugin } from 'vite'

/**
 * The published schemas name their dialect by address. The app does not use it,
 * so the built files are kept free of it.
 */
export function withoutSchemaDialect(): Plugin {
  return {
    name: 'without-schema-dialect',
    enforce: 'pre',
    transform: (code, id) =>
      /[\\/]docs[\\/]schemas[\\/][^\\/]+\.schema\.json$/.test(id)
        ? JSON.stringify({ ...JSON.parse(code), $schema: undefined })
        : undefined,
  }
}
