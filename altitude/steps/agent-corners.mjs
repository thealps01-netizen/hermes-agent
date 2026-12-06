// Screenshot the window and write the sidebar's agent card boxes (rounded to device pixels) beside it,
// for corner-arcs.py. SHOT=<name> names the pair in .altitude-sandbox/shots (default agent-corners).
export default async ({ page, log }) => {
  await page.mouse.move(900, 600)
  await page.waitForTimeout(1300)
  const name = process.env.SHOT ?? 'agent-corners'
  const cards = await page.evaluate(() => {
    const k = devicePixelRatio
    return [...document.querySelectorAll('.portal-sidebar [data-slot="agent-heading"]')].map(c => {
      const b = c.getBoundingClientRect()
      return { name: c.innerText.split('\n')[0], left: Math.round(b.left * k), top: Math.round(b.top * k), right: Math.round(b.right * k), bottom: Math.round(b.bottom * k), radius: Math.round(parseFloat(getComputedStyle(c).borderTopLeftRadius) * k) }
    }).filter(c => c.bottom > c.top && c.top >= 0 && c.bottom < innerHeight * k)
  })
  await page.screenshot({ path: `.altitude-sandbox/shots/${name}.png` })
  const fs = await import('node:fs')
  fs.writeFileSync(`.altitude-sandbox/shots/${name}.json`, JSON.stringify(cards))
  log(`${cards.length} cards → ${name}.png/.json`)
}
