// Hover sweep: hover every visible control in the main regions (title band, rail, sidebar, tab strip,
// chat bar, composer, status line) and measure the hover fill against the control's content.
// The fill is whichever of the element, its ::before/::after, or its parent changes background or
// shadow under the pointer. Gaps are fill edge to content edge (text, icons). Flags:
//   V  content's centre more than 1px off the fill's centre, vertically (gaps differ by more than 2px)
//   H  the same horizontally, for controls built to centre (icon-only, or a centring layout)
//   O  content sticks out of the fill
// Prints flagged controls (and a count); SHOT_PREFIX shoots each flagged one hovered, zoomed.
export default async ({ page, log, shot }) => {
  // MENU=model: open the composer's model picker first and sweep its rows instead of the shell.
  const menu = process.env.MENU === 'model'
  if (menu) {
    await page.locator("[data-portal-composer] [data-testid='model-pill']").first().click()
    await page.waitForTimeout(600)
  }
  const SEL = menu
    ? "[role='menu'] :is([role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox'], [role='option'])"
    : [
    "[data-slot='portal-title-band'] :is(button, a, [role='button'], .portal-title-band-search)",
    "[data-slot='global-nav'] :is(button, a)",
    '.portal-sidebar :is(button, a, [role="button"], .portal-session-row)',
    "[data-zone-tabstrip] [role='tab']",
    '.portal-chat-bar-tools button',
    "[data-slot='composer-dock'] button",
    "[data-slot='portal-status-bar-items'] > *"
  ].join(', ')
  const ids = await page.evaluate(sel => {
    const seen = new Set()
    return [...document.querySelectorAll(sel)].filter(e => {
      const b = e.getBoundingClientRect()
      if (b.width < 8 || b.height < 8 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) return false
      const s = getComputedStyle(e)
      if (s.visibility === 'hidden' || Number(s.opacity) === 0 || s.pointerEvents === 'none') return false
      const key = `${Math.round(b.left)},${Math.round(b.top)}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    }).slice(0, 80).map((e, i) => { e.dataset.hoverSweep = String(i); return i })
  }, SEL)
  const snap = () => page.evaluate(() => [...document.querySelectorAll('[data-hover-sweep]')].map(e => {
    const st = x => x ? `${x.backgroundColor}|${x.backgroundImage.slice(0, 40)}|${x.boxShadow.slice(0, 40)}|${x.opacity}` : ''
    return [st(getComputedStyle(e)), st(getComputedStyle(e, '::before')), st(getComputedStyle(e, '::after')), st(e.parentElement && getComputedStyle(e.parentElement))]
  }))
  await page.mouse.move(2, innerHeightGuess(await page.evaluate(() => innerHeight)))
  await page.waitForTimeout(300)
  const rest = await snap()
  const flagged = []
  let measured = 0
  for (const i of ids) {
    const el = page.locator(`[data-hover-sweep="${i}"]`)
    const box = await el.boundingBox()
    if (!box) continue
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(260)
    const r = await page.evaluate(([i, rest]) => {
      const e = document.querySelector(`[data-hover-sweep="${i}"]`)
      const st = x => `${x.backgroundColor}|${x.backgroundImage.slice(0, 40)}|${x.boxShadow.slice(0, 40)}|${x.opacity}`
      const eb = e.getBoundingClientRect()
      const pseudoBox = which => {
        const c = getComputedStyle(e, which)
        const n = v => parseFloat(v)
        const l = n(c.left), t = n(c.top), w = n(c.width), h = n(c.height)
        if ([l, t, w, h].some(Number.isNaN)) return eb
        return { left: eb.left + l, top: eb.top + t, right: eb.left + l + w, bottom: eb.top + t + h, width: w, height: h }
      }
      const now = [st(getComputedStyle(e)), st(getComputedStyle(e, '::before')), st(getComputedStyle(e, '::after')), e.parentElement ? st(getComputedStyle(e.parentElement)) : '']
      const changed = now.findIndex((v, k) => v !== rest[k])
      if (changed < 0) return null
      // The parent lighting up under a small control inside it (a card's chevron) is the container's
      // hover, measured when the sweep reaches the container; not this control's fill.
      const pb = e.parentElement.getBoundingClientRect()
      if (changed === 3 && pb.width * pb.height > 3 * eb.width * eb.height) return null
      const fill = [eb, pseudoBox('::before'), pseudoBox('::after'), e.parentElement.getBoundingClientRect()][changed]
      // Content: text runs and icons inside the control, clipped to what shows (an ellipsised title's
      // hidden run is not content).
      const clipOf = node => {
        let b = { left: eb.left, right: eb.right, top: eb.top, bottom: eb.bottom }
        for (let p = node; p && p !== e.parentElement; p = p.parentElement) {
          const ps = getComputedStyle(p)
          if (ps.overflowX !== 'visible' || ps.overflowY !== 'visible' || ps.textOverflow === 'ellipsis') {
            const pb = p.getBoundingClientRect()
            b = { left: Math.max(b.left, pb.left), right: Math.min(b.right, pb.right), top: Math.max(b.top, pb.top), bottom: Math.min(b.bottom, pb.bottom) }
          }
        }
        return b
      }
      const clipRect = (rr, cb) => ({ left: Math.max(rr.left, cb.left), right: Math.min(rr.right, cb.right), top: Math.max(rr.top, cb.top), bottom: Math.min(rr.bottom, cb.bottom) })
      const rects = []
      let hasText = false
      const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const t = walker.currentNode
        if (!t.textContent.trim()) continue
        const pe = t.parentElement; const ps = getComputedStyle(pe)
        if (ps.visibility === 'hidden' || Number(ps.opacity) === 0) continue
        const cb = clipOf(pe)
        const rg = document.createRange(); rg.selectNodeContents(t)
        for (const rr of rg.getClientRects()) {
          const c2 = clipRect(rr, cb)
          if (c2.right - c2.left > 0.5 && c2.bottom - c2.top > 0.5) { rects.push(c2); hasText = true }
        }
      }
      for (const g of e.querySelectorAll('svg')) {
        const gb = g.getBoundingClientRect(); const gs = getComputedStyle(g)
        if (!(gb.width > 0 && gb.height > 0 && gs.visibility !== 'hidden' && Number(gs.opacity) > 0)) continue
        // The drawn glyph, not the icon's square: the contents' bounding box in viewBox units, scaled,
        // plus half the stroke.
        let r = gb
        try {
          const bb = g.getBBox(); const vb = g.viewBox.baseVal
          if (bb.width > 0 && vb && vb.width > 0) {
            const sx = gb.width / vb.width; const sy = gb.height / vb.height
            const sw = (parseFloat(gs.strokeWidth) || 0) / 2
            r = { left: gb.left + (bb.x - vb.x - sw) * sx, right: gb.left + (bb.x - vb.x + bb.width + sw) * sx, top: gb.top + (bb.y - vb.y - sw) * sy, bottom: gb.top + (bb.y - vb.y + bb.height + sw) * sy }
          }
        } catch {}
        rects.push(clipRect(r, clipOf(g)))
      }
      for (const g of e.querySelectorAll('.codicon')) {
        const gb = g.getBoundingClientRect(); const gs = getComputedStyle(g)
        if (gb.width > 0 && gb.height > 0 && gs.visibility !== 'hidden' && Number(gs.opacity) > 0) rects.push(clipRect(gb, clipOf(g)))
      }
      // Chips and marks drawn as filled boxes (shortcut keys, a tag, ladder bars, a status dot) show
      // their own edge: their box is content.
      for (const g of e.querySelectorAll('*')) {
        const gs = getComputedStyle(g); const gb = g.getBoundingClientRect()
        const filled = gs.backgroundColor !== 'rgba(0, 0, 0, 0)' && gs.backgroundColor !== 'transparent'
        const ring = parseFloat(gs.borderTopWidth) > 0 && gs.borderTopStyle !== 'none' && !gs.borderTopColor.endsWith(', 0)')
        // A badge pinned to a corner (an unread dot) sits on the content, it is not part of it.
        const badge = gs.position === 'absolute' && gb.width <= 8 && gb.height <= 8
        if ((filled || ring) && !badge && gb.width > 0 && gb.height > 0 && gb.width < eb.width * 0.9 && gs.visibility !== 'hidden' && Number(gs.opacity) > 0) rects.push(clipRect(gb, clipOf(g)))
      }
      if (!rects.length) return { skip: true }
      const c = { left: Math.min(...rects.map(x => x.left)), right: Math.max(...rects.map(x => x.right)), top: Math.min(...rects.map(x => x.top)), bottom: Math.max(...rects.map(x => x.bottom)) }
      const g = { l: c.left - fill.left, r: fill.right - c.right, t: c.top - fill.top, b: fill.bottom - c.bottom }
      // Horizontal centring is only asked of controls built to centre their content: icon-only
      // buttons, and controls whose own layout centres (justify-content or text-align centre).
      const es = getComputedStyle(e)
      const centred = !hasText || es.justifyContent === 'center' || es.textAlign === 'center'
      const flags = (Math.abs(g.t - g.b) > 2 ? 'V' : '') + (centred && Math.abs(g.l - g.r) > 2 ? 'H' : '') + (Math.min(g.l, g.r, g.t, g.b) < -0.5 ? 'O' : '')
      const name = (e.getAttribute('aria-label') || e.textContent.trim() || e.dataset.slot || e.className.toString()).slice(0, 28)
      return { name, where: ['self', '::before', '::after', 'parent'][changed], fill: `${fill.width.toFixed(0)}x${fill.height.toFixed(0)}`, g: `l${g.l.toFixed(1)} r${g.r.toFixed(1)} t${g.t.toFixed(1)} b${g.b.toFixed(1)}`, flags, box: { x: fill.left, y: fill.top, w: fill.width, h: fill.height } }
    }, [i, rest[i]])
    if (!r || r.skip) continue
    measured++
    if (r.flags) {
      flagged.push(r)
      if (process.env.SHOT_PREFIX) await shot(`${process.env.SHOT_PREFIX}-${flagged.length}`, { clip: { x: Math.max(0, r.box.x - 12), y: Math.max(0, r.box.y - 12), width: r.box.w + 24, height: r.box.h + 24 } })
    }
  }
  await page.evaluate(() => document.querySelectorAll('[data-hover-sweep]').forEach(e => delete e.dataset.hoverSweep))
  await page.mouse.move(2, 2)
  if (menu) await page.keyboard.press("Escape")
  for (const [k, r] of flagged.entries()) log(`${k + 1}. [${r.flags}] "${r.name}" fill ${r.fill} on ${r.where}: ${r.g}`)
  log(`hover sweep: ${ids.length} controls, ${measured} with a hover fill and content, ${flagged.length} flagged`)
}

// A resting pointer spot inside the window but on no control: the window's bottom-left corner.
function innerHeightGuess(h) { return Math.max(2, h - 2) }
