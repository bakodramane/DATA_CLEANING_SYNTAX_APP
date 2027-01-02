// The production build talks to its own origin only, and its policy blocks the
// page from reaching any other.
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { translate } from '../../src/i18n'
import type { LanguageCode } from '../../src/i18n/types'
import { createSyntheticSpssSav } from '../fixtures/spssSav'
import { createSyntheticTaggedStataDta } from '../fixtures/stataDta'
import { createMinimalXlsx } from '../fixtures/xlsx'

const CSV = [
  'variable_name,variable_label,data_type,role',
  'household_id,Household identifier,identifier,identifier',
  'age,Age in completed years,integer,analysis',
].join('\n')

/** Records what the page and the service worker ask for, and what is refused. */
async function watch(context: BrowserContext) {
  const seen = {
    requests: [] as { url: string; fromServiceWorker: boolean }[],
    webSockets: [] as string[],
    violations: [] as string[],
    errors: [] as string[],
  }
  context.on('request', (request) =>
    seen.requests.push({
      url: request.url(),
      fromServiceWorker: request.serviceWorker() !== null,
    }),
  )
  const watchPage = (page: Page) => {
    page.on('websocket', (socket) => seen.webSockets.push(socket.url()))
    page.on('pageerror', (error) => seen.errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') {
        seen.errors.push(message.text())
      }
    })
  }
  context.pages().forEach(watchPage)
  context.on('page', watchPage)
  await context.exposeBinding('reportViolation', (_source, report: string) => {
    seen.violations.push(report)
  })
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const { reportViolation } = window as unknown as {
        reportViolation: (report: string) => void
      }
      reportViolation(`${event.effectiveDirective} ${event.blockedURI}`)
    })
  })

  return seen
}

const serviceWorkerReady = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })

for (const language of ['en', 'fr'] as LanguageCode[]) {
  test(`the full workflow stays on its own origin (${language})`, async ({
    page,
    context,
    baseURL,
  }, info) => {
    const t = (key: string) => translate(language, key)
    const button = (key: string) =>
      page.getByRole('button', { name: t(key), exact: true })
    const heading = (key: string) =>
      expect(page.getByRole('heading', { name: t(key) })).toBeVisible()
    const step = (id: string) =>
      page
        .locator('.stepper')
        .getByRole('button', { name: t(`workflow.${id}`) })
        .click()
    const shown = (name: string) =>
      expect(
        page
          .locator('td, .manual-variable-row')
          .getByText(name, { exact: true })
          .first(),
      ).toBeVisible()

    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const seen = await watch(context)

    await page.goto('./')
    await serviceWorkerReady(page)
    // Loaded again, the page is served by the service worker.
    await page.reload()
    await page
      .getByLabel(translate('en', 'app.languageSelector'))
      .selectOption(language)
    const build = (await page.locator('.build-id').innerText()).match(
      /\d+\.\d+\.\d+ \(.*\)/,
    )![0]
    await button('common.continue').click()

    // Every import route, before there is any work a new import would replace.
    const upload = async (name: string, buffer: Buffer, variable: string) => {
      await step('metadata')
      const path = info.outputPath(name)
      writeFileSync(path, buffer)
      await page.locator('.step-panel input[type="file"]').setInputFiles(path)
      await heading('variables.title')
      await shown(variable)
    }
    await button('metadata.loadDemo').click()
    await shown('household_id')
    await step('metadata')
    await page.getByLabel(t('metadata.pasteCsv')).fill(CSV)
    await button('metadata.importPastedCsv').click()
    await shown('age')
    await upload('dictionary.csv', Buffer.from(CSV), 'household_id')
    await upload('dictionary.xlsx', createMinimalXlsx(), 'sex')
    await upload(
      'codebook.xml',
      readFileSync('tests/fixtures/dictionaries/ddi-household-codebook.xml'),
      'age',
    )
    await upload(
      'metadata.dta',
      Buffer.from(createSyntheticTaggedStataDta()),
      'household_id',
    )
    await upload('metadata.sav', Buffer.from(createSyntheticSpssSav()), 'HHID')
    await step('metadata')
    await button('metadata.loadDemo').click()
    await shown('household_id')

    // Manual entry.
    await step('metadata')
    await page.getByLabel(t('manual.variableName')).fill('visits')
    await page.getByLabel(t('manual.variableType')).selectOption('count')
    await page.getByLabel(t('manual.validMinimum')).fill('0')
    await button('manual.addVariable').click()
    await shown('visits')

    // The record key and a comparison rule.
    await step('variables')
    await page
      .getByLabel(t('record.addKey'))
      .selectOption({ label: 'household_id' })
    await expect(page.locator('[data-duplicate-check]')).toHaveText(
      t('record.duplicates.included'),
    )

    // A preset change through its dialog, and a decision on a rule.
    await step('rules')
    await page.getByLabel(t('ruleForm.name')).fill('Visits')
    await page.getByLabel(t('ruleForm.condition')).fill('visits > 30')
    await page.getByLabel(t('ruleForm.reason')).fill('Unusually many visits')
    await button('ruleForm.add').click()
    await expect(page.locator('.comparison-list')).toContainText('visits > 30')
    const checkbox = page
      .locator('.rule-group input[type="checkbox"]:enabled:not(:checked)')
      .first()
    await checkbox.click()
    await page.locator('input[value="analysis_ready_imputation"]').click()
    await button('preview.apply').click()
    await expect(
      page.locator('input[value="analysis_ready_imputation"]'),
    ).toBeChecked()

    // The dialog that protects work from a new import.
    await step('metadata')
    await button('metadata.loadDemo').click()
    await button('replace.cancel').click()

    await step('plan')
    await heading('plan.title')
    await step('syntax')
    for (const target of ['SPSS v18', 'Stata v14', 'R', 'Python']) {
      await page.getByRole('tab', { name: target, exact: true }).click()
      const script = await page.locator('.code-preview pre').innerText()
      expect(script).toContain(build)
      expect(script).toContain('flag_record_key_duplicate')
      expect(script).toContain('flag_step_rule_r1_consistency')
      await button('common.copy').click()
      await expect(button('common.copied')).toBeVisible()
      const copied = await page.evaluate(() => navigator.clipboard.readText())
      expect(copied.trim()).toBe(script.trim())
      await expect(button('common.copy')).toBeVisible()
    }

    await step('export')
    const downloads = page.getByRole('button', {
      name: new RegExp(`^${t('common.download')} `),
    })
    await expect(downloads).toHaveCount(7)
    for (const download of await downloads.all()) {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        download.click(),
      ])
      expect(readFileSync((await file.path())!, 'utf8')).toContain(build)
    }

    // Saving, reopening, a converted plan and a refused file.
    const openText = async (name: string, text: string) => {
      const path = info.outputPath(name)
      writeFileSync(path, text)
      const chooser = page.waitForEvent('filechooser')
      await button('projectFile.open').click()
      await (await chooser).setFiles(path)
    }
    const [project] = await Promise.all([
      page.waitForEvent('download'),
      button('projectFile.save').click(),
    ])
    await openText('saved.json', readFileSync((await project.path())!, 'utf8'))
    await heading('variables.title')
    await openText(
      'plan.json',
      readFileSync('tests/fixtures/cleaning-plan-v0.9.0.json', 'utf8'),
    )
    await expect(page.locator('.open-notices')).toBeVisible()
    await openText('broken.json', '{')
    await expect(page.getByRole('alert')).toBeVisible()

    // Autosave, recovery after a refresh, and deleting what is stored.
    await page.getByRole('alert').getByRole('button').click()
    await expect(page.locator('.autosave-status')).toHaveAttribute(
      'data-state',
      'kept',
    )
    await page.reload()
    await button('recovery.restore').click()
    await button('stored.delete').click()
    await button('stored.confirm').click()
    await expect(page.locator('.autosave-status')).toHaveAttribute(
      'data-state',
      'deleted',
    )

    const origin = new URL(baseURL!).origin
    const foreign = seen.requests.filter(
      ({ url }) => !/^(blob|data):/.test(url) && new URL(url).origin !== origin,
    )
    expect(foreign).toEqual([])
    expect(seen.webSockets).toEqual([])
    expect(seen.violations).toEqual([])
    expect(seen.errors).toEqual([])
    // The record does include what the service worker fetched.
    expect(
      seen.requests.filter((request) => request.fromServiceWorker).length,
    ).toBeGreaterThan(5)
  })
}

/** A second origin that counts everything that reaches it. */
async function otherOrigin() {
  const hits: string[] = []
  const server = createServer((request, response) => {
    hits.push(`${request.method} ${request.url}`)
    response.writeHead(200, { 'access-control-allow-origin': '*' })
    response.end()
  })
  server.on('upgrade', (request, socket) => {
    hits.push(`UPGRADE ${request.url}`)
    socket.destroy()
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo

  return {
    url: `http://127.0.0.1:${port}`,
    hits,
    close: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}

async function tryToLeave(page: Page, url: string) {
  await page.evaluate((url) => {
    void fetch(`${url}/fetch`).catch(() => undefined)
    new Image().src = `${url}/image`
    const script = document.createElement('script')
    script.src = `${url}/script`
    document.body.append(script)
    navigator.sendBeacon(`${url}/beacon`, 'x')
    new WebSocket(`${url.replace('http', 'ws')}/socket`)
  }, url)
}

for (const bypassCSP of [false, true]) {
  test.describe(bypassCSP ? 'without the policy' : 'with the policy', () => {
    test.use({ bypassCSP, serviceWorkers: 'block' })

    test(`requests to another origin ${bypassCSP ? 'arrive (control)' : 'are blocked'}`, async ({
      page,
      context,
    }) => {
      const other = await otherOrigin()
      const seen = await watch(context)
      await page.goto('./')
      await tryToLeave(page, other.url)

      if (bypassCSP) {
        await expect.poll(() => other.hits.length).toBe(5)
      } else {
        await expect.poll(() => seen.violations.length).toBe(5)
        await page.waitForTimeout(500)
        expect(other.hits).toEqual([])
        expect(
          seen.violations.map((report) => report.split(' ')[0]).sort(),
        ).toEqual([
          'connect-src',
          'connect-src',
          'connect-src',
          'img-src',
          'script-src-elem',
        ])
      }
      other.close()
    })
  })
}
