import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import JSZip from 'jszip'

async function openCleanWorkbench(page: Page) {
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByTestId('composer-workspace')).toBeVisible()
}

test('keeps every workspace within a 390px mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openCleanWorkbench(page)

  const workspaces = [
    { nav: 'nav-composer', view: 'composer-workspace' },
    { nav: 'nav-linter', view: 'linter-workspace' },
    { nav: 'nav-scope', view: 'scope-workspace' }
  ]

  for (const workspace of workspaces) {
    await page.getByTestId(workspace.nav).click()
    await expect(page.getByTestId(workspace.view)).toBeVisible()
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth
          ),
        { message: `${workspace.view} should not overflow the document horizontally` }
      )
      .toBeLessThanOrEqual(0)
  }
})

test('exports nested Scope Map guidance with its paths and content intact', async ({ page }) => {
  await openCleanWorkbench(page)
  await page.getByTestId('nav-scope').click()
  await expect(page.getByTestId('scope-workspace')).toBeVisible()

  const rootContent = '# Root acceptance guide\n\n- Run all repository checks.'
  const nestedContent = '# Payments acceptance guide\n\n- Run `npm test` for this service.'

  await page.getByTestId('scope-node-.').click()
  await page.getByTestId('scope-content-editor').fill(rootContent)
  await page.getByTestId('new-scope-path').fill('services/payments')
  await page.getByTestId('add-scope').click()
  await expect(page.getByTestId('scope-node-services/payments')).toHaveAttribute(
    'aria-selected',
    'true'
  )
  await page.getByTestId('scope-content-editor').fill(nestedContent)
  await expect(page.getByTestId('scope-content-editor')).toHaveValue(nestedContent)

  const downloadPromise = page.waitForEvent('download')
  await page.getByTestId('export-scope-zip').click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('agents-md-scopes.zip')
  const downloadPath = await download.path()
  if (!downloadPath) throw new Error('Playwright did not expose the downloaded ZIP path')

  const zip = await JSZip.loadAsync(await readFile(downloadPath))
  expect(Object.keys(zip.files)).toEqual(
    expect.arrayContaining([
      'AGENTS.md',
      'services/',
      'services/payments/',
      'services/payments/AGENTS.md'
    ])
  )
  expect(zip.file('payments/AGENTS.md')).toBeNull()
  expect(await zip.file('AGENTS.md')?.async('string')).toBe(`${rootContent}\n`)
  expect(await zip.file('services/payments/AGENTS.md')?.async('string')).toBe(`${nestedContent}\n`)
})
