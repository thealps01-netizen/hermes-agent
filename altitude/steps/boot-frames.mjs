// Film the opening: while the connecting overlay is up, shoot the mark and the word under it every
// ~120ms (boot-NN.png), logging the phase, boot progress and whether the theme shows the mark.
export default async ({ page, log, shot }) => {
  const t0 = Date.now()
  let n = 0, seen = false
  while (Date.now() - t0 < 90000) {
    const s = await page.evaluate(() => {
      const m = document.querySelector('[data-slot="connecting-mark"]')
      if (!m) return null
      const b = m.closest('[data-slot="connecting-stack"]').getBoundingClientRect()
      return { phase: m.dataset.phase, p: m.style.getPropertyValue('--boot-progress'), shown: getComputedStyle(m).display !== 'none', box: [b.left, b.top, b.width, b.height] }
    }).catch(() => null)
    if (!s) { if (seen) break; await page.waitForTimeout(80); continue }
    seen = true
    // While connecting, one frame a second is enough; the join is filmed densely.
    if (s.phase === 'live' && n > 3 && Date.now() - (globalThis.lastLive || 0) < 1000) { await page.waitForTimeout(60); continue }
    if (s.phase === 'live') globalThis.lastLive = Date.now()
    const [x, y, w, h] = s.box
    await shot(`boot-${String(n).padStart(2, '0')}`, { clip: { x: x + w / 2 - 110, y: y - 30, width: 220, height: h + 60 } }).catch(() => {})
    log(`${String(n).padStart(2, '0')} t=${Date.now() - t0}ms phase=${s.phase} progress=${s.p} shown=${s.shown}`)
    n++
    await page.waitForTimeout(s.phase === 'live' ? 90 : 20)
  }
  log(seen ? `frames: ${n}` : 'overlay never seen')
}
