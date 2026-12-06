// Shoot the rail's wing badge at 4x (wing-<SHOT>.png) with the rail open, and print the glyph's size.
export default async ({ page, log }) => {
  const badge = page.locator('.portal-nav-wing-badge').first()
  if (!(await badge.count())) return log('no wing badge')
  const b = await badge.boundingBox()
  const glyph = await page.locator('.portal-nav-wing-glyph').first().evaluate(e => {
    const s = getComputedStyle(e)
    return `${s.width}x${s.height} mask-size ${s.maskSize} transform ${s.transform}`
  })
  log(`badge ${b.width}x${b.height}; glyph ${glyph}`)
  const cdp = await page.context().newCDPSession(page)
  const { data } = await cdp.send('Page.captureScreenshot', { clip: { x: b.x - 4, y: b.y - 4, width: b.width + 8, height: b.height + 8, scale: 4 }, format: 'png' })
  const fs = await import('node:fs')
  fs.writeFileSync(`.altitude-sandbox/shots/wing-${process.env.SHOT ?? 'now'}.png`, Buffer.from(data, 'base64'))
}
