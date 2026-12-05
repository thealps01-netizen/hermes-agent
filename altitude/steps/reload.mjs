// Reload the app window and wait for it to settle (drops anything a step injected).
export default async ({ page }) => { await page.reload(); await page.waitForTimeout(7000) }
