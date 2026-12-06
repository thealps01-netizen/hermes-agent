// Stage the demo sandbox for recording: a 16:9 viewport (1760x990, the window's own width so the
// layout matches what the owner sees), the usage-stats card declined, the Overview pane open, the
// Hermes chat "Draft the v0.24 release notes" in front, and the pointer parked away from the chrome.
export default async ({ page, log }) => {
  await page.setViewportSize({ height: 990, width: 1760 })
  await page.waitForTimeout(600)

  const decline = page.getByRole('button', { exact: true, name: 'No thanks' })

  if (await decline.count()) {
    await decline.first().click()
  }

  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Draft the v0\.24 release notes/ }).first().click()
  await page.waitForTimeout(1200)

  // The Overview pane: open it when it is hidden.
  const toggle = page.locator('[data-slot="portal-side-panel-toggle"][aria-label="Show right sidebar"]')
  const overviewShown = !(await toggle.count())

  if (!overviewShown) {
    await toggle.first().click()
    await page.waitForTimeout(900)
  }

  await page.mouse.move(900, 600)
  log(`staged: viewport ${await page.evaluate(() => `${innerWidth}x${innerHeight}`)}, overview ${overviewShown ? 'was open' : 'opened'}`)
}
