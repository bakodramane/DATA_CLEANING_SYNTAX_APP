// After one visit the production build opens and works with no network and no
// server, and a new build replaces it whole.
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { build } from 'vite'
import { translate } from '../../src/i18n'
import type { LanguageCode } from '../../src/i18n/types'
import { SERVERS } from '../../playwright.production.config'
import { createSyntheticSpssSav } from '../fixtures/spssSav'
import { createMinimalXlsx } from '../fixtures/xlsx'
import { startStaticServer } from './staticServer'

const directory = (name: string) => `node_modules/.tmp/production/${name}`
const server = (name: string) => SERVERS.find((item) => item.name === name)!

const serviceWorkerReady = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })

function filesOf(root: string, folder = root): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    return entry.isDirectory()
      ? filesOf(root, path)
      : [relative(root, path).replaceAll('\\', '/')]
  })
}

/** Visits once, then takes away the page, the server and the network. */
async function visitThenCutNetwork(
  context: BrowserContext,
  project: string,
  waitForServiceWorker: boolean,
) {
  const host = await startStaticServer(directory(project), server(project).path)
  const first = await context.newPage()
  await first.goto(host.url)
  await expect(first.locator('.build-id')).toBeVisible()
  if (waitForServiceWorker) {
    await serviceWorkerReady(first)
  }
  await first.close()
  await host.stop()
  await context.setOffline(true)

  return host.url
}

test('@offline the app opens and works with no network and no server', async ({
  context,
}, info) => {
  const url = await visitThenCutNetwork(context, info.project.name, true)
  // The server is gone, not only reported as unreachable.
  await expect(fetch(url)).rejects.toThrow()

  const problems: string[] = []
  const notFromCache: string[] = []
  // A new tab each time: Chrome stops a tab that has saved about ten files.
  const openApp = async () => {
    const page = await context.newPage()
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('requestfailed', (request) => problems.push(request.url()))
    page.on('response', (response) => {
      if (/^http/.test(response.url()) && !response.fromServiceWorker()) {
        notFromCache.push(response.url())
      }
    })
    await page.goto(url)
    return page
  }
  let page = await openApp()

  // Every built file is held, so nothing loaded later can be missing: scripts,
  // styles, icons and the manifest. The app has no font files.
  const files = filesOf(directory(info.project.name)).filter(
    (file) => !/^(sw|workbox-[\w-]+)\.js$/.test(file),
  )
  expect(files.length).toBeGreaterThan(8)
  const missing = await page.evaluate(async (files) => {
    const results = await Promise.all(
      files.map(async (file) => {
        const response = await fetch(file).catch(() => undefined)
        return response?.ok ? undefined : file
      }),
    )
    return results.filter(Boolean)
  }, files)
  expect(missing).toEqual([])

  for (const language of ['en', 'fr'] as LanguageCode[]) {
    if (language !== 'en') {
      await page.close()
      page = await openApp()
    }
    const t = (key: string) => translate(language, key)
    const button = (key: string) =>
      page.getByRole('button', { name: t(key), exact: true })
    const step = (id: string) =>
      page
        .locator('.stepper')
        .getByRole('button', { name: t(`workflow.${id}`) })
        .click()
    const shown = (name: string) =>
      expect(page.getByText(name, { exact: true }).first()).toBeVisible()
    const upload = async (name: string, buffer: Buffer, variable: string) => {
      await step('metadata')
      const path = info.outputPath(name)
      writeFileSync(path, buffer)
      await page.locator('.step-panel input[type="file"]').setInputFiles(path)
      await shown(variable)
    }

    await page.locator('.ui-language-selector select').selectOption(language)
    await upload('dictionary.xlsx', createMinimalXlsx(), 'sex')
    await upload('metadata.sav', Buffer.from(createSyntheticSpssSav()), 'HHID')
    await step('metadata')
    await button('metadata.loadDemo').click()
    await shown('household_id')

    await step('rules')
    await expect(page.locator('.rule-group').first()).toBeVisible()
    await step('plan')
    await step('syntax')
    for (const target of ['SPSS v18', 'Stata v14', 'R', 'Python']) {
      await page.getByRole('tab', { name: target }).click()
      await expect(page.locator('.code-preview pre')).toContainText('flag_')
    }
    await step('export')
    const downloads = page.getByRole('button', {
      name: new RegExp(`^${t('common.download')} `),
    })
    await expect(downloads).toHaveCount(6)
    for (const download of await downloads.all()) {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        download.click(),
      ])
      expect(readFileSync((await file.path())!, 'utf8')).not.toBe('')
    }
  }

  expect(problems).toEqual([])
  expect(notFromCache).toEqual([])
})

test.describe('control', () => {
  test.use({ serviceWorkers: 'block' })

  test('@offline without the service worker the app does not open offline', async ({
    context,
  }, info) => {
    const url = await visitThenCutNetwork(context, info.project.name, false)
    const page = await context.newPage()

    await expect(page.goto(url)).rejects.toThrow(/net::ERR_/)
  })
})

test('@offline a new build replaces the old one whole', async ({
  page,
  context,
}, info) => {
  const { path, buildBase } = server(info.project.name)
  const updated = '9.9.9 (second build of the test)'
  const newer = info.outputPath('newer')
  process.env.VITE_BASE_PATH = buildBase
  await build({
    logLevel: 'error',
    define: { __BUILD_ID__: JSON.stringify(updated) },
    build: { outDir: newer, emptyOutDir: true },
  })
  const mainScript = (root: string) =>
    readFileSync(join(root, 'index.html'), 'utf8').match(
      /assets\/index-[\w-]+\.js/,
    )![0]
  const older = directory(info.project.name)
  expect(mainScript(newer)).not.toBe(mainScript(older))

  // What each page load showed: the build named, and the script that ran.
  const loads: { build: string; script: string }[] = []
  await context.exposeBinding('reportLoad', (_source, load) => {
    loads.push(load)
  })
  await context.addInitScript(() => {
    addEventListener('load', () => {
      setTimeout(() => {
        const { reportLoad } = window as unknown as {
          reportLoad: (load: unknown) => void
        }
        reportLoad({
          build: document.querySelector('.build-id')?.textContent ?? '',
          script:
            document.querySelector<HTMLScriptElement>('script[type="module"]')
              ?.src ?? '',
        })
      }, 100)
    })
  })
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))

  const host = await startStaticServer(older, path)
  await page.goto(host.url)
  await serviceWorkerReady(page)
  await page.reload()
  await expect(page.locator('.build-id')).not.toContainText(updated)

  host.serve(newer)
  // The old build is served from the cache and finds the new one. The app then
  // reloads itself, unless the new worker took over before the app was
  // listening; in that case the next load shows the new build.
  await page.reload()
  await expect(async () => {
    const footer = page.locator('.build-id')
    try {
      await expect(footer).toContainText(updated, { timeout: 5_000 })
    } catch (error) {
      await page.reload()
      throw error
    }
  }).toPass({ timeout: 40_000 })
  await expect.poll(() => loads.at(-1)?.build).toContain(updated)
  for (const load of loads) {
    const isNew = load.build.includes(updated)
    expect(load.build).not.toBe('')
    expect(load.script).toContain(mainScript(isNew ? newer : older))
  }
  expect(loads.some((load) => !load.build.includes(updated))).toBe(true)

  await page.close()
  await host.stop()
  await context.setOffline(true)
  const offline = await context.newPage()
  await offline.goto(host.url)
  await expect(offline.locator('.build-id')).toContainText(updated)
  const cached = await offline.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (name) =>
          (await (await caches.open(name)).keys()).map(({ url }) => url),
        ),
      )
    ).flat(),
  )
  expect(cached.some((url) => url.includes(mainScript(older)))).toBe(false)
  expect(problems).toEqual([])
})
