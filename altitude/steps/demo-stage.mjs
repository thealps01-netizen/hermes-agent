// Stage the demo sandbox for recording: the video's window size (1600x900), the usage-stats card
// declined, the Hermes chat "Draft the v0.24 release notes" in front, the Overview pane open, and the
// pointer parked away from the chrome.
export default async ({ page, log }) => {
  await page.setViewportSize({ height: 900, width: 1600 })
  await page.waitForTimeout(600)

  const decline = page.getByRole('button', { exact: true, name: 'No thanks' })

  if (await decline.count()) {
    await decline.first().click()
  }

  await page.keyboard.press('Escape')

  // The rail starts folded: the tour opens it from the wing.
  if ((await page.locator('[data-slot="global-nav"]').boundingBox()).width > 120) {
    await page.locator('[data-slot="global-nav-badge"]').click()
    await page.waitForTimeout(900)
  }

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
