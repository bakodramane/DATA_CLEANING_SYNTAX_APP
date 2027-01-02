// A new version waits until the analyst asks for it, in every tab, and replaces
// the old one whole.
import { expect, test, type Page } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { translate } from '../../src/i18n'
import { SERVERS } from '../../playwright.production.config'
import { startStaticServer } from './staticServer'

const UPDATED = '9.9.9 (second build of the test)'
const directory = (name: string) => `node_modules/.tmp/production/${name}`
const server = (name: string) => SERVERS.find((item) => item.name === name)!
const t = (key: string) => translate('en', key)
const button = (page: Page, key: string) =>
  page.getByRole('button', { name: t(key), exact: true })
const surveyName = (page: Page) => page.getByLabel(t('project.surveyName'))
const footer = (page: Page) => page.locator('.build-id')
const prompt = (page: Page) => page.locator('.update-prompt')

const mainScript = (root: string) =>
  readFileSync(join(root, 'index.html'), 'utf8').match(
    /assets\/index-[\w-]+\.js/,
  )![0]

async function newerBuild(buildBase: string, outDir: string) {
  process.env.VITE_BASE_PATH = buildBase
  await build({
    logLevel: 'error',
    define: { __BUILD_ID__: JSON.stringify(UPDATED) },
    build: { outDir, emptyOutDir: true },
  })
}

const serviceWorkerReady = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })

const checkForUpdate = (page: Page) =>
  page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())!.update()
  })

/** Lost when the page is loaded again. */
const mark = (page: Page) =>
  page.evaluate(() => {
    Object.assign(window, { sameLoad: true })
  })
const marked = (page: Page) => page.evaluate(() => 'sameLoad' in window)

const kept = (page: Page) =>
  expect(page.locator('.autosave-status')).toHaveAttribute('data-state', 'kept')

test('@offline a new version waits, and one tab updating does not reload another', async ({
  page,
  context,
}, info) => {
  const { path, buildBase } = server(info.project.name)
  const older = directory(info.project.name)
  const newer = info.outputPath('newer')
  await newerBuild(buildBase, newer)
  expect(mainScript(newer)).not.toBe(mainScript(older))
  const problems: string[] = []
  context.on('page', (opened) =>
    opened.on('pageerror', (error) => problems.push(error.message)),
  )
  page.on('pageerror', (error) => problems.push(error.message))

  const host = await startStaticServer(older, path)
  await page.goto(host.url)
  await serviceWorkerReady(page)
  await page.reload()
  await surveyName(page).fill('Tab one')
  await kept(page)
  const other = await context.newPage()
  await other.goto(host.url)
  await surveyName(other).fill('Tab two')
  await kept(other)
  await mark(page)
  await mark(other)

  // Found, and announced in both tabs; neither reloads.
  host.serve(newer)
  await checkForUpdate(page)
  await expect(prompt(page)).toContainText(t('update.ready'))
  await expect(prompt(other)).toContainText(t('update.ready'))
  await page.waitForTimeout(1000)
  expect(await marked(page)).toBe(true)
  expect(await marked(other)).toBe(true)

  // Postponed: still the old version after a reload, and asked again.
  await button(page, 'update.later').click()
  await expect(prompt(page)).toHaveCount(0)
  await page.reload()
  await expect(footer(page)).not.toContainText(UPDATED)
  await button(page, 'recovery.restore').click()
  await expect(prompt(page)).toContainText(t('update.ready'))

  await button(page, 'update.now').click()
  await expect(footer(page)).toContainText(UPDATED)
  await expect(page.getByRole('dialog')).toContainText('Tab one')
  await button(page, 'recovery.restore').click()
  await expect(surveyName(page)).toHaveValue('Tab one')

  // The other tab is told, is not reloaded, and works without the server.
  await expect(prompt(other)).toContainText(t('update.elsewhere'))
  expect(await marked(other)).toBe(true)
  await expect(footer(other)).not.toContainText(UPDATED)
  await host.stop()
  await context.setOffline(true)
  await button(other, 'metadata.loadDemo')
    .or(button(other, 'common.continue'))
    .click()
  await button(other, 'metadata.loadDemo').click()
  await other
    .locator('.stepper')
    .getByRole('button', { name: t('workflow.export') })
    .click()
  const [script] = await Promise.all([
    other.waitForEvent('download'),
    other
      .getByRole('button', {
        name: `${t('common.download')} ${t('download.rScript')}`,
      })
      .click(),
  ])
  expect(readFileSync((await script.path())!, 'utf8')).toContain('flag_')

  // With autosave off, reloading waits for a file.
  await button(other, 'autosave.turnOff').click()
  await other
    .locator('.stepper')
    .getByRole('button', { name: t('workflow.project') })
    .click()
  await surveyName(other).fill('Tab two, not kept')
  await button(other, 'update.reload').click()
  await expect(prompt(other)).toContainText(t('update.unsafe'))
  expect(await marked(other)).toBe(true)
  await Promise.all([
    other.waitForEvent('download'),
    prompt(other)
      .getByRole('button', { name: t('projectFile.saveFile') })
      .click(),
  ])
  await button(other, 'update.reload').click()
  await expect(footer(other)).toContainText(UPDATED)

  await page.close()
  await other.close()
  const offline = await context.newPage()
  await offline.goto(host.url)
  await expect(footer(offline)).toContainText(UPDATED)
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

// v0.9.0 registers its service worker to update by itself. A build that does
// the same stands in for it.
test('@offline a tab of an auto-updating build is not reloaded by the new version', async ({
  page,
  context,
}, info) => {
  const { path, buildBase } = server(info.project.name)
  const newer = info.outputPath('newer')
  await newerBuild(buildBase, newer)
  const source = resolve(info.outputPath('auto-source'))
  const auto = resolve(info.outputPath('auto'))
  mkdirSync(source, { recursive: true })
  writeFileSync(
    join(source, 'index.html'),
    '<!doctype html><body>auto-update build<script type="module" src="./main.js"></script>',
  )
  writeFileSync(
    join(source, 'main.js'),
    "import { registerSW } from 'virtual:pwa-register'\nregisterSW({ immediate: true })\n",
  )
  await build({
    configFile: false,
    logLevel: 'error',
    root: source,
    base: buildBase,
    plugins: [VitePWA({ registerType: 'autoUpdate' })],
    build: { outDir: auto, emptyOutDir: true },
  })

  const host = await startStaticServer(auto, path)
  await page.goto(host.url)
  await serviceWorkerReady(page)
  await page.reload()
  await mark(page)
  host.serve(newer)
  await checkForUpdate(page)
  await expect
    .poll(() =>
      page.evaluate(async () =>
        Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
      ),
    )
    .toBe(true)
  await page.waitForTimeout(1000)
  expect(await marked(page)).toBe(true)
  await expect(page.locator('body')).toContainText('auto-update build')

  // The new version is used once every tab of the old one is closed.
  await page.close()
  const next = await context.newPage()
  await expect(async () => {
    await next.goto(host.url)
    await expect(footer(next)).toContainText(UPDATED, { timeout: 3000 })
  }).toPass({ timeout: 30_000 })
  await host.stop()
})
