// Every popup the rail opens, one at a time: where its box sits against the rail and its trigger
// (left edge, gap from the rail's right edge, top/bottom against the trigger), its kind and variant.
export default async ({ page, log }) => {
  const nav = page.locator('[data-slot="global-nav"]')
  const rail = await nav.boundingBox()
  const triggers = await nav.locator('button').evaluateAll(els => els.map((e, i) => ({ i, label: e.getAttribute('aria-label') || e.innerText.trim(), haspopup: e.getAttribute('aria-haspopup') })).filter(t => t.haspopup))
  for (const t of triggers) {
    const btn = nav.locator('button').nth(t.i)
    const tb = await btn.boundingBox()
    await btn.click()
    await page.waitForTimeout(500)
    const pop = await page.evaluate(() => {
      const el = [...document.querySelectorAll('[data-radix-popper-content-wrapper] > *')].filter(e => e.getClientRects().length).pop()
      if (!el) return null
      const b = el.getBoundingClientRect()
      return { slot: el.dataset.slot, variant: el.dataset.variant, side: el.dataset.side, align: el.dataset.align, x: b.x, y: b.y, w: b.width, h: b.height, arrow: !!el.querySelector('[data-slot="popover-arrow"]') }
    })
    if (pop) log(`${t.label.padEnd(18)} ${pop.slot}/${pop.variant ?? '-'} side=${pop.side} align=${pop.align} left=${pop.x.toFixed(0)} gap=${(pop.x - (rail.x + rail.width)).toFixed(0)} top-vs-trigger=${(pop.y - tb.y).toFixed(0)} bottom-vs-trigger=${(pop.y + pop.h - (tb.y + tb.height)).toFixed(0)} ${pop.w | 0}x${pop.h | 0} arrow=${pop.arrow}`)
    else log(`${t.label}: nothing`)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
  }
}
