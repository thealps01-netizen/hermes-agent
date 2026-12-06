// For the last trace: each marked part's box (x, y, height, margin-top) and its parent's gap, and for
// each step row the x of its glyph and its title text, to line up the card's columns and rhythm.
export default async ({ page, log }) => log(await page.evaluate(() => {
  const g = [...document.querySelectorAll('[data-slot="aui_response-group"]')].pop()
  const gb = g.getBoundingClientRect()
  const r = e => { const b = e.getBoundingClientRect(); return `x${(b.left - gb.left).toFixed(1)} y${(b.top - gb.top).toFixed(1)} w${b.width.toFixed(0)} h${b.height.toFixed(1)}` }
  const parts = [...g.querySelectorAll('[data-trace-part]')].map(p => {
    const c = getComputedStyle(p); const pc = getComputedStyle(p.parentElement)
    return `${p.dataset.tracePart.padEnd(4)} ${(p.dataset.slot || p.className.toString().split(' ')[0]).slice(0, 22).padEnd(22)} ${r(p)} mt${c.marginTop} parent-gap ${pc.rowGap} ${pc.display}`
  })
  const textX = e => {
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
    while (w.nextNode()) if (w.currentNode.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(w.currentNode); return (rg.getBoundingClientRect().left - gb.left).toFixed(1) + ` "${w.currentNode.textContent.trim().slice(0, 16)}"` }
    return '-'
  }
  const rows = [...g.querySelectorAll('[data-tool-row], [data-slot="delegate-row"], [data-slot="aui_thinking-disclosure"], [data-slot="aui_background-result"]')].map(row => {
    const glyph = row.querySelector('[data-slot="tool-glyph"], [data-slot="delegate-icon"]')
    return `${(row.dataset.slot || 'tool-row').padEnd(24)} ${r(row)} glyph ${glyph ? (glyph.getBoundingClientRect().left - gb.left).toFixed(1) : '-'} text ${textX(row)}`
  })
  return parts.join('\n') + '\n--\n' + rows.join('\n') + `\ncard h ${g.querySelector('[data-slot="turn-trace-card"]')?.style.height}`
}))
