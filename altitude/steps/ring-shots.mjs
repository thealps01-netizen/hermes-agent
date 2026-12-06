// Find every visible working mark (Hermes' .glyph-spinner and the sidebar's working glyph), print each
// one's box, colour and animation, and shoot up to four of them at 4x, three frames 150ms apart, into
// one strip: ring-<SHOT>.png (rows = marks, columns = frames). Run while a turn is working.
import fs from 'node:fs'

export default async ({ page, log }) => {
  const marks = await page.evaluate(() =>
    [...document.querySelectorAll(".glyph-spinner, .portal-indicator-glyph[data-glyph='spinner']")]
      .filter(e => e.getClientRects().length && e.getBoundingClientRect().width > 2)
      .slice(0, 4)
      .map(e => {
        const b = e.getBoundingClientRect(), s = getComputedStyle(e)
        const where = e.closest('[data-slot]')?.getAttribute('data-slot') ?? ''
        return { x: b.x, y: b.y, w: b.width, h: b.height, color: s.color, anim: s.animationName, state: e.parentElement?.dataset.state ?? '', where }
      })
  )
  if (!marks.length) return log('no working marks on screen')
  for (const m of marks) log(`${m.where} ${m.state} ${m.w.toFixed(1)}x${m.h.toFixed(1)} ${m.color} ${m.anim}`)
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  for (let f = 0; f < 3; f++) {
    for (const [i, m] of marks.entries()) {
      const { data } = await cdp.send('Page.captureScreenshot', { clip: { x: m.x - 6, y: m.y - 6, width: m.w + 12, height: m.h + 12, scale: 4 }, format: 'png' })
      frames.push({ i, f, data })
    }
    await page.waitForTimeout(150)
  }
  const dir = '.altitude-sandbox/shots/ring'
  fs.mkdirSync(dir, { recursive: true })
  for (const { i, f, data } of frames) fs.writeFileSync(`${dir}/${process.env.SHOT ?? 'now'}-${i}-${f}.png`, Buffer.from(data, 'base64'))
  log(`${frames.length} frames in ${dir}`)
}
