// With a page open (PAGE, default Agents), fold or open the rail and check the page follows it: shoot
// mid-snap, compare the page's left edge with the rail's right edge each frame, and time the frames.
export default async ({ page, log, shot }) => {
  const name = process.env.PAGE || 'Agents'
  await page.locator('[data-slot="global-nav"] :is(a, button)').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).first().click()
  await page.waitForTimeout(1500)
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => {
      window.__gaps = []
      window.__frames = []
      let last = performance.now()
      const end = last + 700
      const tick = now => {
        window.__frames.push(now - last); last = now
        const rail = document.querySelector('[data-slot="global-nav"]').getBoundingClientRect()
        const pageEl = document.querySelector('[data-overlay-surface][data-page-surface]')
        if (pageEl) window.__gaps.push(Math.round(pageEl.getBoundingClientRect().left - rail.right))
        if (now < end) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await page.locator('[data-slot="global-nav-badge"]').click()
    await page.waitForTimeout(120)
    await shot(`page-snap-${i}`)
    await page.waitForTimeout(700)
    const { f, gaps } = await page.evaluate(() => ({ f: window.__frames, gaps: window.__gaps }))
    const long = f.filter(x => x > 25)
    log(`run ${i}: ${f.length} frames, longest ${Math.max(...f).toFixed(0)}ms, over 25ms ${long.length}; page-to-rail gap per frame min ${Math.min(...gaps)} max ${Math.max(...gaps)}`)
  }
}
