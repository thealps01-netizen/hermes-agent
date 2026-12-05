// Capture motion frames: the working mark (hop) and the red pass when an agent card is selected.
import fs from 'node:fs'
export default async ({ page, shot, log }) => {
  const mark = page.locator('.portal-indicator-glyph[data-glyph="spinner"]').first()
  if (await mark.count()) {
    const box = await mark.boundingBox()
    const clip = { x: box.x - 3, y: box.y - 3, width: box.width + 6, height: box.height + 6 }
    for (let i = 0; i < 5; i++) { await shot(`hop-${i}`, { clip, scale: 'device' }); await page.waitForTimeout(240) }
    log('hop bg-pos', await mark.evaluate(e => getComputedStyle(e).backgroundPosition), 'children shown', await mark.evaluate(e => [...e.children].some(c => getComputedStyle(c).display !== 'none')))
  } else log('no working mark on screen')
  const card = page.locator('[data-slot="agent-group"][aria-label^="researcher"] [data-slot="agent-heading"] .portal-agent-chat')
  const head = page.locator('[data-slot="agent-group"][aria-label^="researcher"] [data-slot="agent-heading"]')
  await card.click()
  const t0 = Date.now()
  for (const t of [80, 500, 750, 1100, 1900]) {
    while (Date.now() - t0 < t) await page.waitForTimeout(10)
    const b = await head.boundingBox()
    await shot(`dusk-${t}`, { clip: { x: b.x - 4, y: b.y - 4, width: b.width + 8, height: b.height + 8 } })
  }
  log('active', await head.getAttribute('data-active-agent'), 'after-opacity', await head.evaluate(e => getComputedStyle(e, '::after').opacity))
}
