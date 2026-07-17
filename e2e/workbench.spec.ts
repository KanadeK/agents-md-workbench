import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByTestId('composer-workspace')).toBeVisible()
})

test('uses the React template and downloads AGENTS.md', async ({ page }) => {
  await page.getByTestId('template-select').selectOption('react-vite')
  await page.getByTestId('composer-projectName').fill('Customer portal')

  const downloadPromise = page.waitForEvent('download')
  await page.getByTestId('download-agents').click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('AGENTS.md')
  const path = await download.path()
  expect(path).not.toBeNull()
  const markdown = await readFile(path as string, 'utf8')
  expect(markdown).toContain('# Customer portal')
  expect(markdown).toContain('npm test')
})

test('imports package.json and applies reviewed command suggestions', async ({ page }) => {
  const input = page.getByTestId('composer-dropzone').locator('input[type="file"]')
  await input.setInputFiles({
    name: 'package.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        name: 'reviewed-import',
        packageManager: 'npm@11.0.0',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          test: 'vitest run',
          lint: 'eslint .',
          typecheck: 'tsc --noEmit',
          format: 'prettier --write .'
        }
      })
    )
  })

  await expect(page.getByTestId('apply-import-suggestions')).toBeVisible()
  await page.getByTestId('apply-import-suggestions').click()
  await expect(page.getByTestId('composer-devCommand')).toHaveValue('npm run dev')
  await expect(page.getByTestId('composer-testCommand')).toHaveValue('npm test')
  await expect(page.getByTestId('composer-packageManager')).toHaveValue('npm')
})

test('reports deterministic problems in a low quality file', async ({ page }) => {
  await page.getByTestId('nav-linter').click()
  await page.getByTestId('linter-editor').fill('TODO: your-command-here')
  await page.getByTestId('run-lint').click()

  await expect(page.getByTestId('lint-issues')).toContainText('AG001')
  await expect(page.getByTestId('lint-issues')).toContainText('AG005')
})

test('checks nested guidance against its scope path', async ({ page }) => {
  await page.getByTestId('nav-linter').click()
  const issues = page.getByTestId('lint-issues')

  await expect(issues).not.toContainText('AG014')
  await page.getByTestId('linter-scope-path').fill('services/payments')
  await page.getByTestId('run-lint').click()

  await expect(issues).toContainText('AG014')
})

test('jumps from an issue to its source line', async ({ page }) => {
  await page.getByTestId('nav-linter').click()
  const editor = page.getByTestId('linter-editor')
  await editor.fill('# Guide\n\nTODO: add the real test command')
  await page.getByTestId('run-lint').click()

  const issue = page.locator('details.issue', { hasText: 'AG005' })
  await issue
    .getByRole('button')
    .filter({ hasText: /Jump|定位/ })
    .click()
  await expect(editor).toBeFocused()
  const selection = await editor.evaluate((element: HTMLTextAreaElement) => element.selectionStart)
  expect(selection).toBeGreaterThan(0)
})

test('applies a safe fix and improves the score', async ({ page }) => {
  await page.getByTestId('nav-linter').click()
  await page.getByTestId('linter-editor').fill(`# Useful guide

## Setup

- Install with \`npm ci\`.

## Test

- Run \`npm test\`.

## Code style

- Use TypeScript strict mode.

## Boundaries

- Do not bypass repository checks.

## Validation

- Run all tests after changing code.

\`\`\`sh
npm test`)
  await page.getByTestId('run-lint').click()

  const score = page.locator('.score-number > span')
  const before = Number(await score.textContent())
  await page.getByTestId('fix-AG016').click()
  await expect(page.getByTestId('fix-AG016')).toHaveCount(0)
  const after = Number(await score.textContent())
  expect(after).toBeGreaterThan(before)
})

test('creates nested guidance and previews inherited content', async ({ page }) => {
  await page.getByTestId('nav-scope').click()
  await page.locator('[data-testid="scope-node-."]').click()
  await page.getByTestId('scope-content-editor').fill('# Root rule\n\n- Run root checks.')
  await page.getByTestId('new-scope-path').fill('services/payments')
  await page.getByTestId('add-scope').click()
  await page
    .getByTestId('scope-content-editor')
    .fill('# Payments rule\n\n- Run payment service checks.')

  await expect(page.getByTestId('effective-guidance')).toContainText('Root rule')
  await expect(page.getByTestId('effective-guidance')).toContainText('Payments rule')
})

test('exports the scope tree as a ZIP archive', async ({ page }) => {
  await page.getByTestId('nav-scope').click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByTestId('export-scope-zip').click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('agents-md-scopes.zip')
  const path = await download.path()
  expect(path).not.toBeNull()
  expect((await readFile(path as string)).byteLength).toBeGreaterThan(100)
})

test('switches the complete interface to Simplified Chinese', async ({ page }) => {
  await page.getByTestId('language-select').selectOption('zh-CN')

  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.getByTestId('nav-linter')).toContainText('检查')
  await expect(
    page.getByTestId('composer-workspace').getByRole('heading', {
      level: 1,
      name: '编写清晰的项目指导'
    })
  ).toBeVisible()
})

test('switches between dark and light themes', async ({ page }) => {
  await page.getByTestId('theme-select').selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.getByTestId('theme-select').selectOption('light')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('has no horizontal overflow on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()

  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth
  }))
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth)
})

test('restores the composer draft after a refresh', async ({ page }) => {
  await page.getByTestId('composer-projectName').fill('Persistent local draft')
  await page.reload()

  await expect(page.getByTestId('composer-projectName')).toHaveValue('Persistent local draft')
})

test('clears local data and restores the initial state', async ({ page }) => {
  await page.getByTestId('composer-projectName').fill('Remove this draft')
  await page.getByTestId('theme-select').selectOption('dark')
  await page.getByTestId('clear-local-data').click()
  await page.getByTestId('confirm-clear-data').click()

  await expect(page.getByTestId('composer-projectName')).not.toHaveValue('Remove this draft')
  await expect(page.getByTestId('theme-select')).toHaveValue('system')
  const storedState = await page.evaluate(() =>
    Object.fromEntries(
      Object.entries(localStorage).filter(([key]) => key.startsWith('agents-md-workbench'))
    )
  )
  expect(JSON.stringify(storedState)).not.toContain('Remove this draft')
  expect(storedState['agents-md-workbench:state:v2']).toContain('"theme":"system"')
  expect(storedState).not.toHaveProperty('agents-md-workbench:state:v1')
  expect(storedState).not.toHaveProperty('agents-md-workbench')
})

test('supports the keyboard shortcut for downloading the current file', async ({ page }) => {
  const downloadPromise = page.waitForEvent('download')
  await page.keyboard.press('Control+S')
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('AGENTS.md')
})
