// Dump the live run card (the last [data-tool-group]) as a box tree: every element with its box
// relative to the card, padding, fill, border, radius, display/order, and own text. DEPTH (default 9).
export default async ({ page, log }) => {
  log(await page.evaluate(depth => {
    const g = [...document.querySelectorAll('[data-tool-group]')].pop()
    if (!g) return 'no run card'
    g.scrollIntoView({ block: 'center' })
    const o = g.getBoundingClientRect()
    const alpha = c => { const m = c.match(/\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].replace(/^srgb /, '').split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1 }
    const lines = []
    const walk = (el, d) => {
      if (d > depth || lines.length > 140) return
      const b = el.getBoundingClientRect(); if (!b.width && !b.height) return
      const cs = getComputedStyle(el)
      const paint = [alpha(cs.backgroundColor) > 0.02 && `bg=${cs.backgroundColor}`, parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth) > 0 && alpha(cs.borderTopColor) > 0.02 && `bd=${cs.borderTopWidth}/${cs.borderRightWidth}/${cs.borderBottomWidth}/${cs.borderLeftWidth}`, parseFloat(cs.borderTopLeftRadius) > 0 && `r=${cs.borderRadius}`].filter(Boolean).join(' ')
      const slot = el.dataset.slot ? `[${el.dataset.slot}]` : ''
      const flags = [...el.attributes].filter(a => /^data-(tool|disclosure|drawer|conversation)/.test(a.name)).map(a => a.name.replace('data-', '')).join(',')
      const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').slice(0, 28)
      lines.push(`${'  '.repeat(d)}<${el.tagName.toLowerCase()}${slot} ${flags} .${(el.className?.baseVal ?? el.className).toString().split(' ').slice(0, 3).join('.')}> x=${Math.round(b.left - o.left)} y=${Math.round(b.top - o.top)} ${Math.round(b.width)}x${Math.round(b.height)} pad=${cs.padding} ${cs.display}${paint ? ' ' + paint : ''}${own ? ` "${own}"` : ''}`)
      if (el.tagName !== 'svg' && !el.classList.contains('glyph-spinner')) for (const c of el.children) walk(c, d + 1)
    }
    walk(g, 0)
    return lines.join('\n')
  }, Number(process.env.DEPTH || 9)))
}
