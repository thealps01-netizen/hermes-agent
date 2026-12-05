// With the model picker and its first options submenu open, report where the chosen effort name
// sits against the Effort heading (baseline gap), and the WCAG contrast of the menu's quiet text
// (headings, chips) against the menu fill at its darkest and lightest point.
export default async ({ page, log }) => {
  await page.keyboard.press('Escape')
  await page.locator('[data-slot="composer-root"] button').filter({ hasText: /model/i }).first().click()
  await page.waitForTimeout(700)
  await page.locator('[role="menu"] [aria-haspopup="menu"]').first().hover()
  await page.waitForTimeout(800)
  log(await page.evaluate(() => {
    const parse = c => { const m = c.match(/\(([^)]+)\)/); const p = m[1].replace(/^srgb /, '').split(/[ ,/]+/).filter(Boolean).map(Number); const srgb = /srgb/.test(c); return { r: srgb ? p[0] * 255 : p[0], g: srgb ? p[1] * 255 : p[1], b: srgb ? p[2] * 255 : p[2], a: p.length > 3 ? p[3] : 1 } }
    const lum = ({ r, g, b }) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
    const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 })
    const ratio = (fg, bg) => { const a = lum(over(fg, bg)) + 0.05, b = lum(bg) + 0.05; return (Math.max(a, b) / Math.min(a, b)).toFixed(2) }
    const menu = document.querySelector('[data-slot="dropdown-menu-content"]:has([data-slot="model-catalog-menu"])')
    const img = getComputedStyle(menu).backgroundImage
    const stops = img !== 'none' ? [...img.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])) : [parse(getComputedStyle(menu).backgroundColor)]
    const out = []
    const sub = document.querySelector('[data-slot="dropdown-menu-sub-content"]')
    const steps = sub?.querySelector('[data-effort-steps]')
    const labels = [...(sub?.querySelectorAll('[data-slot="dropdown-menu-label"]') || [])]
    const effortHead = labels[labels.length - 1]
    if (steps && effortHead) {
      const checked = steps.querySelector('[data-state="checked"]')
      const after = checked && getComputedStyle(checked, '::after')
      const gb = steps.getBoundingClientRect(); const hb = effortHead.getBoundingClientRect()
      const hs = getComputedStyle(effortHead)
      const nameBottom = gb.top + parseFloat(after.top) + parseFloat(after.lineHeight || after.fontSize) 
      out.push(`effort heading text box ${Math.round(hb.top + parseFloat(hs.paddingTop))}..${Math.round(hb.bottom - parseFloat(hs.paddingBottom))}; name box ${Math.round(gb.top + parseFloat(after.top))}..${Math.round(nameBottom)} (name "${after.content}")`)
    }
    for (const [label, el] of [['heading', menu.querySelector('[data-slot="model-catalog-menu"] [role="group"] > [role="menuitem"]:not([aria-haspopup])')], ['submenu heading', effortHead], ['row', menu.querySelector('[data-slot="dropdown-menu-sub-trigger"]')]]) {
      if (!el) continue
      const fg = parse(getComputedStyle(el).color)
      out.push(`${label}: ${stops.map(s => ratio(fg, s)).join(' / ')} (against each fill stop)`)
    }
    return out.join('\n')
  }))
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
}
