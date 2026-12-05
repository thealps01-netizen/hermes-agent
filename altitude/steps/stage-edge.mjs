// Find thin drawn lines (fill, border or shadow) near the stage card's left edge and report how far
// they run past the card's top and bottom; also report the title band's height against the native
// window controls and the stage card's top. Shoots both corners at 4x.
export default async ({ page, log, shot }) => {
  const r = await page.evaluate(() => {
    const alpha = c => { if (!c || c === 'transparent') return 0; const m = c.match(/\(([^)]+)\)/); if (!m) return 1; const p = m[1].replace(/^srgb /, '').split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1 }
    const stage = document.querySelector('[data-tree-group][data-window-top]:not([data-zone-pane="sessions"])') || document.querySelector('[data-slot="layout-cover"]')
    const sb = stage.getBoundingClientRect()
    const out = [`stage ${stage.dataset.slot || stage.className.toString().slice(0, 40)} x=${sb.left.toFixed(1)}..${sb.right.toFixed(1)} y=${sb.top.toFixed(1)}..${sb.bottom.toFixed(1)} r=${getComputedStyle(stage).borderRadius}`]
    const band = document.querySelector('.portal-title-band')
    if (band) { const b = band.getBoundingClientRect(); out.push(`band y=${b.top}..${b.bottom} h=${b.height} inset-top var=${getComputedStyle(document.documentElement).getPropertyValue('--portal-workspace-inset-top')} titlebar-h=${getComputedStyle(document.documentElement).getPropertyValue('--titlebar-height')} wco=${JSON.stringify(navigator.windowControlsOverlay?.getTitlebarAreaRect?.())}`) }
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect()
      if (b.width > 4 || b.height < 30 || Math.abs(b.left - sb.left) > 14) continue
      const cs = getComputedStyle(el)
      const painted = alpha(cs.backgroundColor) > 0.02 || cs.backgroundImage !== 'none' || (parseFloat(cs.borderLeftWidth) > 0 && alpha(cs.borderLeftColor) > 0.02) || (parseFloat(cs.borderRightWidth) > 0 && alpha(cs.borderRightColor) > 0.02) || cs.boxShadow !== 'none'
      const pseudo = ['::before', '::after'].map(p => { const s = getComputedStyle(el, p); return s.content !== 'none' && (alpha(s.backgroundColor) > 0.02 || s.boxShadow !== 'none') ? `${p} bg=${s.backgroundColor} inset=${s.inset}` : '' }).filter(Boolean)
      if (painted || pseudo.length) out.push(`LINE ${el.tagName.toLowerCase()}${el.dataset.slot ? '[' + el.dataset.slot + ']' : ''}.${el.className.toString().split(' ').slice(0, 3).join('.')} x=${b.left.toFixed(1)} w=${b.width} y=${b.top.toFixed(1)}..${b.bottom.toFixed(1)} past-top=${(sb.top - b.top).toFixed(1)} past-bottom=${(b.bottom - sb.bottom).toFixed(1)} bg=${cs.backgroundColor} bl=${cs.borderLeftWidth} ${cs.borderLeftColor} sh=${cs.boxShadow.slice(0, 40)} ${pseudo.join(' ')}`)
    }
    return { text: out.join('\n'), sb: [sb.left, sb.top, sb.bottom] }
  })
  log(r.text)
  const [x, top, bottom] = r.sb
  await shot('corner-top', { clip: { x: x - 30, y: top - 30, width: 60, height: 60 }, scale: 'device' })
  await shot('corner-bottom', { clip: { x: x - 30, y: bottom - 30, width: 60, height: 60 }, scale: 'device' })
}
