// Open the live run card's first step (as the owner did) and shoot the card (run-open.png); with
// TREE=1 also print the opened step's box tree from the row down.
export default async ({ page, log, shot }) => {
  const card = page.locator('[data-tool-group]').last()
  await card.scrollIntoViewIfNeeded()
  const row = card.locator('[data-tool-row]').first()
  if (!(await row.locator('[data-slot="tool-entry-body"]').count())) {
    await row.locator('[data-slot="disclosure-row-toggle"]').first().click()
    await page.waitForTimeout(600)
  }
  await page.mouse.move(5, 500)
  await page.waitForTimeout(300)
  if (process.env.TREE) log(await row.evaluate(r => {
    const o = r.closest('[data-tool-group]').getBoundingClientRect(); const out = []
    const alpha = c => { const m = c.match(/\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1 }
    const walk = (el, d) => { if (d > 12 || out.length > 80) return; const b = el.getBoundingClientRect(); if (!b.width) return; const cs = getComputedStyle(el)
      const paint = [alpha(cs.backgroundColor) > 0.02 && `bg=${cs.backgroundColor}`, parseFloat(cs.borderTopWidth) + parseFloat(cs.borderLeftWidth) > 0 && alpha(cs.borderTopColor) > 0.02 && `bd=${cs.borderWidth} ${cs.borderTopColor}`, cs.boxShadow !== 'none' && `sh=${cs.boxShadow.slice(0, 50)}`, parseFloat(cs.borderTopLeftRadius) > 0 && `r=${cs.borderRadius}`].filter(Boolean).join(' ')
      out.push(`${'  '.repeat(d)}<${el.tagName.toLowerCase()}${el.dataset.slot ? '[' + el.dataset.slot + ']' : ''} .${(el.className?.baseVal ?? el.className).toString().split(' ').slice(0, 4).join('.')}> x=${Math.round(b.left - o.left)} y=${Math.round(b.top - o.top)} ${Math.round(b.width)}x${Math.round(b.height)} pad=${cs.padding} mar=${cs.margin}${paint ? ' ' + paint : ''}`)
      if (el.tagName !== 'svg' && el.tagName !== 'PRE') for (const c of el.children) walk(c, d + 1) }
    walk(r, 0); return out.join('\n') }))
  const b = await card.boundingBox()
  await shot(process.env.SHOT || 'run-open', { clip: { x: b.x - 16, y: b.y - 16, width: b.width + 32, height: b.height + 32 } })
}
