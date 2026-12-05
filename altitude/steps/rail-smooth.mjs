// Measure how smoothly the rail folds and opens: click the wing badge, record every animation frame's
// interval for 700ms, and report the frame count, the longest frame and how many ran over 25ms.
// Then the same for the way back. RUNS (default 2) round trips.
export default async ({ page, log }) => {
  const runs = Number(process.env.RUNS || 2)
  const once = async label => {
    await page.evaluate(() => {
      window.__frames = []
      let last = performance.now()
      const end = last + 700
      const tick = now => { window.__frames.push(now - last); last = now; if (now < end) requestAnimationFrame(tick) }
      requestAnimationFrame(tick)
    })
    await page.locator('[data-slot="global-nav-badge"]').click()
    await page.waitForTimeout(800)
    const f = await page.evaluate(() => window.__frames)
    const long = f.filter(x => x > 25)
    log(`${label}: ${f.length} frames, longest ${Math.max(...f).toFixed(0)}ms, over 25ms: ${long.length} [${long.map(x => x.toFixed(0)).join(' ')}]`)
  }
  for (let i = 0; i < runs; i++) {
    const collapsed = await page.locator('[data-slot="global-nav"]').getAttribute('data-collapsed')
    await once(collapsed === 'true' ? 'open ' : 'fold ')
    await page.waitForTimeout(300)
  }
}
