// Measure each agent card's status line: text, the line's box against the card, whether the last part
// fits inside the line, the gaps between parts, and whether the dot's halo has room inside every
// clipping box. HOVER=<agent> hovers that card first. Shoots the cards (SHOT, default status-line).
export default async ({ page, log, shot }) => {
  if (process.env.HOVER) await page.locator('[data-slot="agent-heading"]').filter({ hasText: process.env.HOVER }).first().hover()
  else await page.mouse.move(900, 500)
  await page.waitForTimeout(400)
  log(await page.evaluate(() => [...document.querySelectorAll('[data-slot="agent-heading"]')].map(h => {
    const c = h.getBoundingClientRect(); const sub = h.querySelector('.portal-agent-subtitle'); const s = sub.getBoundingClientRect()
    const segs = [...sub.querySelectorAll('.portal-type-cur > .portal-type-seg')].map(e => e.getBoundingClientRect())
    const last = segs.at(-1); const dot = sub.querySelector('.portal-indicator-dot')
    let halo = 'n/a'
    if (dot) {
      const db = dot.getBoundingClientRect(); const r = 3
      halo = 'ok'
      for (let a = dot.parentElement; a && a !== h; a = a.parentElement) {
        const cs = getComputedStyle(a); if (cs.overflow === 'visible') continue
        const b = a.getBoundingClientRect()
        if (db.left - r < b.left - 0.5 || db.top - r < b.top - 0.5 || db.bottom + r > b.bottom + 0.5) halo = `CUT by .${a.className.toString().split(' ')[0]}`
      }
    }
    return `${(h.querySelector('.portal-agent-name')?.textContent || '').padEnd(10)} "${sub.textContent}" line=${Math.round(s.left - c.left)}..${Math.round(s.right - c.left)} text-end=${last ? Math.round(last.right - c.left) : '-'} fits=${last ? last.right <= s.right + 0.5 : true} gaps=${segs.slice(1).map((b, i) => (b.left - segs[i].right).toFixed(1)).join('/') || '-'} halo=${halo} faded=${getComputedStyle(sub).maskImage !== 'none'}`
  }).join('\n')))
  const first = await page.locator('[data-slot="agent-heading"]').first().boundingBox()
  await shot(process.env.SHOT || 'status-line', { clip: { x: first.x - 8, y: first.y - 8, width: first.width + 16, height: 280 } })
}
