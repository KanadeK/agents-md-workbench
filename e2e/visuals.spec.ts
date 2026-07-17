import { expect, test } from '@playwright/test'

async function openStableComposer(page: import('@playwright/test').Page) {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByTestId('composer-workspace')).toBeVisible()
}

test('captures the 1440 by 900 product screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openStableComposer(page)
  await page.screenshot({ path: 'docs/screenshot.png', fullPage: false })
})

test('captures the 1280 by 640 social preview', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 })
  await openStableComposer(page)
  await page.screenshot({ path: 'docs/social-preview.png', fullPage: false })
})

test('captures the mobile product screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openStableComposer(page)
  await page.screenshot({ path: 'docs/mobile-screenshot.png', fullPage: false })
})
