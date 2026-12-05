// Shoot the rail's logo row open and folded (logo-open.png, logo-folded.png) and report the badge,
// the wing's rotation, the wordmark and whether anything in the header overlaps or leaves the card.
export default async ({ page, log, shot }) => {
  const measure = () => page.evaluate(() => {
    const nav = document.querySelector('[data-slot="global-nav"]')
    const badge = nav.querySelector('[data-slot="global-nav-badge"]')
    const glyph = badge.querySelector('.portal-nav-wing-glyph')
    const brand = nav.querySelector('.portal-nav-brand')
    const search = nav.querySelector('.portal-nav-search-btn')
    const b = badge.getBoundingClientRect(), n = brand.getBoundingClientRect(), s = search?.getBoundingClientRect(), r = nav.getBoundingClientRect()
    const m = new DOMMatrix(getComputedStyle(glyph).transform)
    const deg = Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI)
    const bs = getComputedStyle(badge), ns = getComputedStyle(brand)
    const overlap = s && Number(getComputedStyle(search).opacity) > 0.05 && n.right > s.left + 1 && Number(ns.opacity) > 0.05 && brand.scrollWidth > brand.clientWidth + 1
    return `collapsed=${nav.dataset.collapsed} rail=${Math.round(r.width)} badge ${Math.round(b.width)}x${Math.round(b.height)} at x=${Math.round(b.left - r.left)} (centre offset ${Math.round(b.left + b.width / 2 - (r.left + r.width / 2))}) r=${bs.borderRadius} wing=${deg}deg | brand "${brand.textContent}" ${ns.fontSize}/${ns.fontWeight} opacity=${Number(ns.opacity).toFixed(2)} clipped=${brand.scrollWidth > brand.clientWidth + 1} | search ${s ? Math.round(s.width) + 'px' : 'none'} overlap=${!!overlap}`
  })
  const clip = async () => { const r = await page.locator('[data-slot="global-nav"]').boundingBox(); return { x: r.x, y: r.y, width: Math.max(r.width, 240), height: 140 } }
  for (const want of ['false', 'true']) {
    const now = await page.locator('[data-slot="global-nav"]').getAttribute('data-collapsed')
    if (now !== want) { await page.locator('[data-slot="global-nav-badge"]').click(); await page.waitForTimeout(900) }
    await page.mouse.move(800, 500)
    await page.waitForTimeout(500)
    log(await measure())
    await shot(want === 'true' ? 'logo-folded' : 'logo-open', { clip: await clip() })
  }
  await page.locator('[data-slot="global-nav-badge"]').click()
  await page.waitForTimeout(900)
}
