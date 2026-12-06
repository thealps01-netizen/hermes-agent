// The run-trace card of the open chat: shoot it (tcard-<SHOT>.png) and report what it is made of: the
// lane's node kinds, the step glyphs (which icon set), the thought row's type folded and open
// (tcard-<SHOT>-thought.png), and what follows the last step inside and under the card.
export default async ({ page, log }) => {
  const trace = page.locator('[data-turn-trace]').last()
  if (!(await trace.count())) return log('no trace')
  const head = trace.locator('[data-slot="turn-trace-head"]')
  if ((await head.getAttribute('aria-expanded')) === 'false') { await head.click(); await page.waitForTimeout(500) }
  const bg = trace.locator('[data-slot="aui_background-result"] [data-slot="disclosure-row-toggle"]').last()
  if ((await bg.count()) && (await bg.getAttribute('aria-expanded')) === 'false') { await bg.click(); await page.waitForTimeout(400) }
  await trace.scrollIntoViewIfNeeded()
  await page.mouse.move(5, 5)
  const name = process.env.SHOT ?? 'now'
  const info = await trace.evaluate(root => {
    const svg = root.querySelector('[data-slot="turn-trace-lanes"]')
    const nodes = [...(svg?.querySelectorAll('circle, rect') ?? [])].map(n => {
      const s = getComputedStyle(n)
      return `${n.tagName}${n.dataset.shape ? ':' + n.dataset.shape : ''} r=${n.getAttribute('r') ?? n.getAttribute('width')} lane=${n.dataset.lane ?? '-'}${n.hasAttribute('data-hollow') ? ' hollow' : ''} state=${n.dataset.state ?? '-'} fill=${s.fill}`
    })
    const kinds = {}
    for (const k of nodes) { const key = k.replace(/ fill=.*/, '').replace(/state=\S+/, ''); kinds[key] = (kinds[key] ?? 0) + 1 }
    const glyphs = [...root.querySelectorAll('[data-tool-row] svg, [data-tool-row] i, [data-delegate-card] svg')].filter(e => e.getClientRects().length).map(e => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ').filter(c => /tabler|codicon|pixel|lucide/.test(c)).join('.') || String(e.className.baseVal ?? e.className).slice(0, 40)}`)
    const thought = root.querySelector('[data-tool-row][data-tool-kind="thinking"], [data-tool-row]:has([data-slot="thinking-preview"]), [data-slot="thinking-preview"]')
    const ttxt = [...root.querySelectorAll('*')].find(e => e.children.length === 0 && /owner wants both palettes/.test(e.textContent))
    const ts = ttxt ? getComputedStyle(ttxt) : null
    const card = root.querySelector('[data-slot="turn-trace-card"]').getBoundingClientRect()
    const after = [...root.querySelectorAll('[data-trace-part]')].slice(-4).map(p => `${p.dataset.tracePart} y=${p.getBoundingClientRect().top | 0}-${p.getBoundingClientRect().bottom | 0} "${p.innerText.trim().slice(0, 50).replace(/\s+/g, ' ')}"`)
    return { kinds, glyphs: [...new Set(glyphs)], thought: ts ? `${ts.fontFamily.slice(0, 40)} ${ts.fontStyle} ${ts.fontSize} slot=${ttxt.closest('[data-slot]')?.dataset.slot}` : 'none', card: `${card.top | 0}-${card.bottom | 0}`, after, thoughtRow: !!thought }
  })
  log(JSON.stringify(info, null, 1))
  const b = await trace.boundingBox()
  await page.screenshot({ path: `.altitude-sandbox/shots/tcard-${name}.png`, clip: { x: b.x - 8, y: Math.max(0, b.y - 8), width: b.width + 16, height: Math.min(b.height + 16, 1000) } })
  // Open the thought and report its type there.
  const toggle = trace.getByText('Thought', { exact: true }).first()
  if (await toggle.count()) {
    await toggle.click()
    await page.waitForTimeout(400)
    log('open thought: ' + await trace.evaluate(root => {
      const el = [...root.querySelectorAll('p, div, span')].filter(e => e.getClientRects().length && /owner wants both palettes/.test(e.textContent)).pop()
      const s = getComputedStyle(el)
      return `${s.fontFamily.slice(0, 40)} ${s.fontStyle} ${s.fontSize} slot=${el.closest('[data-slot]')?.dataset.slot}`
    }))
    const tb = await toggle.boundingBox()
    await page.screenshot({ path: `.altitude-sandbox/shots/tcard-${name}-thought.png`, clip: { x: b.x - 8, y: tb.y - 8, width: b.width + 16, height: Math.min(tb.height + 60, 400) } })
    await toggle.click()
  }
}
