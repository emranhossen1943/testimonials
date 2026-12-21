import type { Page } from '@playwright/test'

/** Saves a screenshot to docs/evidence/<unit>/ when EVIDENCE=1. Does nothing in a normal run. */
export async function evidence(page: Page, unit: string, name: string, fullPage = false) {
  if (!process.env.EVIDENCE) return
  await page.screenshot({ path: `../docs/evidence/${unit}/${name}.png`, fullPage, animations: 'disabled' })
}

/** Fails when the page is wider than the screen. */
export async function hasNoSidewaysScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
}
