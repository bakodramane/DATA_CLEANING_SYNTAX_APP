// Set by vite.config.ts. Absent in the unit tests.
declare const __BUILD_ID__: string | undefined

export const BUILD_ID =
  typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : undefined
