import { defineConfig, devices } from '@playwright/test'

// Claude Code cloud sessions cannot download Playwright's bundled Chromium,
// so they use the Chrome that is already installed there.
const cloudSession = process.env.CLAUDE_CODE_REMOTE === 'true'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(cloudSession
          ? { channel: 'chrome', launchOptions: { args: ['--no-sandbox'] } }
          : {}),
      },
    },
  ],
})
