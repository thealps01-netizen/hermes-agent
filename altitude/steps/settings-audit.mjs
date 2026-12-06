// Settings look audit: every page of the rail's Settings menu (PAGES=<regex> narrows), its closed
// <details> opened, scrolled top to bottom and shot one screen at a time (set-<SHOT>-<page>-<n>.png).
// On each page it lists what is cut:
//   text   a text box whose content is wider or taller than the box with no ellipsis (cut words)
//   out    an element sticking out of the rounded card or row that clips it (scroll areas excluded)
//   edge   an element cut by the page's scroll area at the left or right (a sideways overflow)
// It only opens, scrolls and reads; it presses nothing on a page.
export default async ({ page, log, shot }) => {
  const name = process.env.SHOT ?? 'now'
  const only = process.env.PAGES && new RegExp(process.env.PAGES, 'i')
  const openMenu = async () => {
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
    await page.waitForTimeout(450)
  }
  await openMenu()
  const items = (await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').allTextContents())
    .map(s => s.trim())
    .filter(s => s && !/search|documentation/i.test(s) && (!only || only.test(s)))
  await page.keyboard.press('Escape')
  let total = 0
  for (const item of items) {
    await openMenu()
    await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').filter({ hasText: item }).first().click()
    await page.waitForTimeout(1700)
    const slug = item.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '')
    const found = await page.evaluate(() => {
      const root = document.querySelector("[data-slot='settings-content']") ?? document.querySelector('[data-overlay-surface][data-page-surface]')
      if (!root) return null
      root.querySelectorAll('details:not([open])').forEach(d => { d.open = true; d.dataset.auditOpened = '' })
      const scroller = [root, ...root.querySelectorAll('*')].find(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) ?? root
      scroller.dataset.auditScroller = ''
      const issues = []
      const label = e => `${e.tagName.toLowerCase()}${e.dataset.slot ? `[${e.dataset.slot}]` : ''} "${(e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 36)}"`
      const sb = scroller.getBoundingClientRect()
      for (const e of root.querySelectorAll('*')) {
        const r = e.getBoundingClientRect()
        if (!r.width || !r.height) continue
        const s = getComputedStyle(e)
        if (s.visibility === 'hidden' || Number(s.opacity) === 0) continue
        // Text kept for screen readers only (a 1px clipped box) is meant to be cut.
        if (r.width <= 1 || r.height <= 1 || s.clipPath === 'inset(50%)') continue
        // text: a leaf-ish text box that clips its own text without an ellipsis
        const ownText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
        if (ownText && s.overflowX !== 'visible' && s.textOverflow !== 'ellipsis' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) && !/auto|scroll/.test(s.overflowX + s.overflowY)) issues.push(`text ${label(e)} ${e.scrollWidth}x${e.scrollHeight} in ${e.clientWidth}x${e.clientHeight}`)
        // out: sticking out of the nearest rounded ancestor that clips (hidden or clip; a scroll area
        // shows the rest by scrolling, so content past it is not cut)
        let p = e.parentElement
        let scrolled = false
        while (p && p !== root) {
          const ps = getComputedStyle(p)
          if (/auto|scroll/.test(ps.overflowX + ps.overflowY)) { scrolled = true; break }
          if (parseFloat(ps.borderTopLeftRadius) >= 6 && /hidden|clip/.test(ps.overflowX + ps.overflowY)) break
          p = p.parentElement
        }
        if (scrolled) p = null
        if (p && p !== root) {
          const pr = p.getBoundingClientRect()
          const over = Math.max(pr.left - r.left, r.right - pr.right, pr.top - r.top, r.bottom - pr.bottom)
          if (over > 1.5 && r.width < pr.width * 1.5) issues.push(`out ${label(e)} by ${over.toFixed(1)}px past ${label(p)}`)
        }
        // edge: cut sideways by the scroll area (an element wholly outside it is off-canvas, not cut)
        const partly = r.right > sb.left && r.left < sb.right
        if (partly && (r.left < sb.left - 1 || r.right > sb.right + 1)) issues.push(`edge ${label(e)} ${r.left.toFixed(0)}..${r.right.toFixed(0)} vs ${sb.left.toFixed(0)}..${sb.right.toFixed(0)}`)
      }
      // one line per distinct issue, outermost first
      return { issues: [...new Set(issues)].slice(0, 40), height: scroller.scrollHeight, view: scroller.clientHeight }
    })
    if (!found) {
      log(`${item}: no page`)
      continue
    }
    const scroller = page.locator('[data-audit-scroller]')
    const steps = Math.min(12, Math.ceil(found.height / Math.max(200, found.view - 60)))
    for (let n = 0; n < steps; n++) {
      await scroller.evaluate((e, n) => { e.scrollTop = n * (e.clientHeight - 60) }, n).catch(() => {})
      await page.mouse.move(2, 2)
      await page.waitForTimeout(350)
      await shot(`set-${name}-${slug}-${n}`)
    }
    log(`${item}: ${steps} screen(s), ${found.issues.length} cut${found.issues.length ? '\n  ' + found.issues.join('\n  ') : ''}`)
    total += found.issues.length
    await page.evaluate(() => {
      document.querySelectorAll('[data-audit-opened]').forEach(d => { d.open = false; delete d.dataset.auditOpened })
      document.querySelectorAll('[data-audit-scroller]').forEach(e => { e.scrollTop = 0; delete e.dataset.auditScroller })
    })
  }
  await page.keyboard.press('Escape')
  log(`settings audit: ${items.length} pages, ${total} cut`)
}
