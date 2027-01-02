import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const next = (page: Page) =>
  page.getByRole('button', { name: 'Continue', exact: true }).click()
const step = (page: Page, name: RegExp) =>
  page.getByRole('button', { name }).first().click()

async function downloadPlan(page: Page) {
  await step(page, /Export/)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download Cleaning Plan JSON/ }).click(),
  ])

  return readFileSync(await download.path(), 'utf8')
}

test('the plan keeps its identity until the content changes', async ({
  page,
}) => {
  await page.goto('./')
  await next(page)
  await page
    .getByRole('button', { name: 'Load demo household survey dictionary' })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Variable review' }),
  ).toBeVisible()

  const first = await downloadPlan(page)
  await step(page, /Rules/)
  expect(await downloadPlan(page)).toBe(first)

  await step(page, /Project/)
  await page.getByLabel('Survey or project name').fill('Renamed survey')
  const renamed = JSON.parse(await downloadPlan(page))
  const original = JSON.parse(first)

  expect(original.id).toMatch(/^project-[0-9a-f-]{36}$/)
  expect(renamed.id).toBe(original.id)
  expect(renamed.metadata.createdAt).toBe(original.metadata.createdAt)
  expect(renamed.metadata.projectRevision).toBeGreaterThan(
    original.metadata.projectRevision,
  )
})
