// Emulate a narrow window (WIDTH css px, default 720), shoot the chat and the tab picker, then clear it.
export default async ({ page, shot, log }) => {
  const width = Number(process.env.WIDTH || 720)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
  try {
    await page.waitForTimeout(1500)
    await page.mouse.move(5, 5)
    log('viewport', await page.evaluate(() => `${innerWidth}x${innerHeight}`))
    const name = process.env.SHOT || `narrow-${width}`
    await shot(name, { clip: { x: 0, y: 0, width, height: 900 } })
    const picker = page.locator('[data-zone-tabstrip] button[aria-haspopup], .portal-tab-overflow-chip').first()
    if (await picker.count()) {
      await picker.click().catch(() => {})
      await page.waitForTimeout(600)
      await shot(`${name}-picker`, { clip: { x: 0, y: 0, width, height: 900 } })
      await page.keyboard.press('Escape')
    } else log('no tab picker visible')
  } finally {
    await cdp.send('Emulation.clearDeviceMetricsOverride')
    await page.waitForTimeout(800)
  }
}
