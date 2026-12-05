// Find open-ended boxes: a box drawn with a visible fill, border or inset ring whose corners are round
// on one edge and square on the other (a card's top or bottom half), where nothing directly past the
// square edge continues it at the same width. Such a box reads as cut off. Prints each hit and shoots
// the first six (open-end-<n>.png). Skips what is not drawn (hidden, faded out, off screen).
export default async ({ page, log, shot }) => {
  const hits = await page.evaluate(() => {
    const alpha = c => { if (!c || c === 'transparent') return 0; const m = c.match(/\(([^)]+)\)/); if (!m) return 1; const parts = m[1].replace(/^srgb /, '').split(/[ ,/]+/).filter(Boolean); return parts.length > 3 ? parseFloat(parts[3]) : 1 }
    const seen = el => { let o = 1; for (let u = el; u; u = u.parentElement) { const s = getComputedStyle(u); if (s.visibility === 'hidden' || s.display === 'none') return 0; o *= Number(s.opacity) } return o }
    const drawn = cs => alpha(cs.backgroundColor) > 0.03 || cs.backgroundImage !== 'none' || (parseFloat(cs.borderLeftWidth) > 0 && alpha(cs.borderLeftColor) > 0.03) || /inset/.test(cs.boxShadow)
    const out = []
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect()
      if (b.width < 40 || b.height < 12 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue
      const cs = getComputedStyle(el)
      if (!drawn(cs)) continue
      const r = k => parseFloat(cs[k]) || 0
      const topRound = r('borderTopLeftRadius') >= 4 && r('borderTopRightRadius') >= 4
      const bottomRound = r('borderBottomLeftRadius') >= 4 && r('borderBottomRightRadius') >= 4
      const edge = topRound && !bottomRound ? 'bottom' : bottomRound && !topRound ? 'top' : null
      if (!edge || seen(el) < 0.05) continue
      // What a page or dialog covers is not on screen: the chat behind an open page is inert.
      if (el.closest('[inert]')) continue
      const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)))
      if (top && !(el.contains(top) || top.contains(el))) continue
      const y = edge === 'bottom' ? b.bottom + 1.5 : b.top - 1.5
      const continues = document.elementsFromPoint(b.left + b.width / 2, y).some(n => {
        if (n === el || el.contains(n) || n.contains(el)) return false
        const nb = n.getBoundingClientRect()
        return Math.abs(nb.left - b.left) < 2 && Math.abs(nb.right - b.right) < 2 && drawn(getComputedStyle(n))
      })
      if (!continues) out.push({ edge, label: `${el.tagName.toLowerCase()}${el.dataset.slot ? '[' + el.dataset.slot + ']' : ''}.${el.className?.toString().split(' ').slice(0, 2).join('.')} "${el.textContent.trim().slice(0, 24)}"`, x: b.left, y: b.top, w: b.width, h: b.height })
    }
    return out
  })
  for (const [i, h] of hits.entries()) {
    log(`${i}: ${h.edge} edge open → ${h.label} at ${Math.round(h.x)},${Math.round(h.y)} ${Math.round(h.w)}x${Math.round(h.h)}`)
    if (i < 6) await shot(`open-end-${i}`, { clip: { x: Math.max(0, h.x - 16), y: Math.max(0, (h.edge === 'bottom' ? h.y + h.h : h.y) - 30), width: Math.min(h.w + 32, 900), height: 60 } })
  }
  if (!hits.length) log('no open-ended boxes')
}
