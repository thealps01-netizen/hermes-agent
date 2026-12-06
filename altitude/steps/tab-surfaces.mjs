// Tab strip surfaces from screen pixels: the strip, the open tab's card (the glide) and a closed tab's
// well, sampled away from text, with the luminance contrast of each tab against the strip.
export default async ({ page, log }) => {
  await page.mouse.move(900, 700)
  await page.waitForTimeout(400)
  const boxes = await page.evaluate(() => {
    const strip = document.querySelector('[data-zone-tabstrip]')
    const tabs = [...strip.querySelectorAll('[role="tab"]')].filter(t => t.getClientRects().length)
    const open = tabs.find(t => t.dataset.active === 'true')
    const closed = tabs.find(t => t.dataset.active !== 'true')
    const r = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height } }
    return { strip: r(strip), open: r(open), closed: closed ? r(closed) : null }
  })
  const sample = async b => {
    const buf = await page.screenshot({ clip: { x: b.x, y: b.y, width: 2, height: 2 } })
    return buf.toString('base64')
  }
  // Points: the open tab and a closed tab 4px in from their left edge at mid height; the strip 3px
  // below the open tab's bottom edge (inside the strip, outside any tab).
  const pts = {
    open: { x: boxes.open.x + 4, y: boxes.open.y + boxes.open.h / 2 },
    closed: boxes.closed && { x: boxes.closed.x + 4, y: boxes.closed.y + boxes.closed.h / 2 },
    strip: { x: boxes.open.x + boxes.open.w / 2, y: boxes.open.y + boxes.open.h + 3 }
  }
  const out = {}
  for (const [k, p] of Object.entries(pts)) if (p) out[k] = await sample(p)
  log(JSON.stringify(out))
}
