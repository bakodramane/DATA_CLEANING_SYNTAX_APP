import { defineConfig, devices } from '@playwright/test'
import { cloudBrowser } from './playwright.config'

// The production build, served as a static host serves it: once at "/", and once
// with the relative default base under a sub-path, as on GitHub Pages.
export const SERVERS = [
  { name: 'root', port: 4173, path: '/', buildBase: '/' },
  { name: 'subpath', port: 4174, path: '/survey-app/', buildBase: './' },
]

const outDir = (name: string) => `node_modules/.tmp/production/${name}`

export default defineConfig({
  testDir: './tests/production',
  timeout: 120_000,
  expect: { timeout: 5_000 },
  webServer: SERVERS.map(({ name, port, path, buildBase }) => ({
    command:
      `VITE_BASE_PATH=${buildBase} npx vite build --outDir ${outDir(name)} --emptyOutDir && ` +
      `VITE_BASE_PATH=${path} npx vite preview --outDir ${outDir(name)} --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}${path}`,
    // A server left running would serve an older build.
    reuseExistingServer: false,
    timeout: 120_000,
  })),
  // The tests of the built app, and the development browser tests run again.
  projects: SERVERS.flatMap(({ name, port, path }) => {
    const use = {
      ...devices['Desktop Chrome'],
      ...cloudBrowser,
      baseURL: `http://127.0.0.1:${port}${path}`,
    }

    return [
      { name, use },
      {
        name: `e2e-${name}`,
        testDir: './tests/e2e',
        timeout: 30_000,
        use,
      },
    ]
  }),
})
