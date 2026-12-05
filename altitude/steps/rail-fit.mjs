// Measure the rail card against its contents and the stage card, in the rail's current state.
// Reports the card box (rail box minus the ::after insets), every nav item that pokes out of it,
// and the stage (layout-cover) top/bottom the card should line up with.
export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const nav = document.querySelector('[data-slot="global-nav"]')
    if (!nav) return 'no rail'
    const r = nav.getBoundingClientRect()
    const a = getComputedStyle(nav, '::after')
    const px = v => parseFloat(v) || 0
    const card = { top: r.top + px(a.top), bottom: r.bottom - px(a.bottom), left: r.left + px(a.left), right: r.right - px(a.right) }
    const cover = document.querySelector('[data-slot="layout-cover"]')?.getBoundingClientRect()
    const out = [`rail collapsed=${nav.dataset.collapsed} box=${[r.left, r.top, r.width, r.height].map(Math.round)} pad=${getComputedStyle(nav).padding}`,
      `card top=${Math.round(card.top)} bottom=${Math.round(card.bottom)} left=${Math.round(card.left)} right=${Math.round(card.right)}`,
      `stage top=${Math.round(cover?.top)} bottom=${Math.round(cover?.bottom)} left=${Math.round(cover?.left)}`]
    for (const el of nav.querySelectorAll('a, button, img, svg, .portal-nav-header, [class*="wordmark"]')) {
      const b = el.getBoundingClientRect()
      if (!b.width || !b.height) continue
      // Skip what is not drawn: the narrow rail fades its labels and search out to nothing.
      let seen = 1
      for (let u = el; u && u !== nav.parentElement; u = u.parentElement) seen *= Number(getComputedStyle(u).opacity)
      if (seen < 0.05) continue
      const over = [b.top < card.top - 0.5 && 'top', b.bottom > card.bottom + 0.5 && 'bottom', b.left < card.left - 0.5 && 'left', b.right > card.right + 0.5 && 'right'].filter(Boolean)
      if (over.length) out.push(`OUT(${over.join(',')}) ${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 20)}" ${[b.left, b.top, b.right, b.bottom].map(Math.round)}`)
    }
    return out.join('\n')
  }))
}
