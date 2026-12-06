// Click an agent card (AGENT, default researcher) and catch what appears while it loads: every 60ms for
// 1.5s, list any spinner / ring / loading element inside the card stack with its box against its card,
// and shoot frames (aload-<ms>.png) of the stack. Then click the first agent back.
export default async ({ page, shot, log }) => {
  const name = process.env.AGENT || 'researcher'
  const stack = page.locator('[data-slot="agent-heading"]')
  await stack.first().waitFor({ timeout: 15000 })
  const first = await stack.first().boundingBox()
  const last = await stack.last().boundingBox()
  const clip = { x: first.x - 8, y: first.y - 8, width: first.width + 16, height: last.y + last.height - first.y + 16 }
  const seen = new Map()
  await page.locator(`[data-slot="agent-group"][aria-label^="${name}"] .portal-agent-chat`).click()
  const t0 = Date.now()
  for (let i = 0; i < 25; i++) {
    const ms = Date.now() - t0
    const found = await page.evaluate(() => {
      const sel = '.glyph-spinner, [data-slot*="spinner"], [data-slot*="loading"], [aria-busy="true"], [role="progressbar"], [data-loading], [data-pending]'
      return [...document.querySelectorAll(`.portal-sidebar ${sel.split(', ').join(', .portal-sidebar ')}`)].filter(e => e.getClientRects().length).map(e => {
        const card = e.closest('[data-slot="agent-heading"]') ?? e.closest('[data-slot="agent-group"]')
        const b = e.getBoundingClientRect(), c = card?.getBoundingClientRect()
        return `${e.tagName}.${String(e.className.baseVal ?? e.className).slice(0, 50)}[${e.dataset.slot ?? ''}] ${b.width.toFixed(0)}x${b.height.toFixed(0)}` + (c ? ` in card: left ${(b.left - c.left).toFixed(1)} right ${(c.right - b.right).toFixed(1)} top ${(b.top - c.top).toFixed(1)} bottom ${(c.bottom - b.bottom).toFixed(1)} (card ${c.width | 0}x${c.height | 0})` : ' (no card)')
      })
    })
    for (const f of found) if (!seen.has(f)) seen.set(f, ms)
    if (i % 3 === 0) await shot(`aload-${String(ms).padStart(4, '0')}`, { clip })
    await page.waitForTimeout(60)
  }
  log([...seen].map(([f, ms]) => `${ms}ms ${f}`).join('\n') || 'no loading element seen')
}
