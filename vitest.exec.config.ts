import { defineConfig } from 'vitest/config'

// Runs generated R and Python scripts. Kept apart from `npm test` because it
// needs R and Python installed; see docs/testing-execution.md.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/exec/**/*.exec.ts'],
    globalSetup: ['tests/exec/globalSetup.ts'],
    testTimeout: 300_000,
    hookTimeout: 300_000,
  },
})
