// Shoot every run-trace card (tool groups and delegation cards) of the last assistant message that has
// one, cropped with a margin, into trace-<PREFIX>-<n>.png; and report each card's live/open state.
export default async ({ page, shot, log }) => {
  const prefix = process.env.PREFIX || 'live'
  await page.mouse.move(5, 5)
  const boxes = await page.evaluate(() => {
    const msgs = [...document.querySelectorAll('[data-slot="aui_assistant-message-content"]')].reverse()
    const msg = msgs.find(m => m.querySelector('[data-tool-group], [data-delegate-card]'))
    if (!msg) return []
    return [...msg.querySelectorAll('[data-tool-group], [data-delegate-card]')].map(el => {
      el.scrollIntoView({ block: 'center' })
      const b = el.getBoundingClientRect()
      return { x: b.x, y: b.y, w: b.width, h: b.height, kind: el.hasAttribute('data-delegate-card') ? 'delegate' : `group live=${el.hasAttribute('data-tool-group-live')} open=${el.hasAttribute('data-tool-group-open')} rows=${el.querySelectorAll('[data-tool-row]').length}` }
    })
  })
  for (const [i, b] of boxes.entries()) {
    log(`${i}: ${b.kind} ${Math.round(b.w)}x${Math.round(b.h)}`)
  }
  if (boxes.length) {
    const top = Math.min(...boxes.map(b => b.y)) - 12
    const bottom = Math.max(...boxes.map(b => b.y + b.h)) + 12
    const left = Math.min(...boxes.map(b => b.x)) - 12
    await shot(`trace-${prefix}`, { clip: { x: left, y: Math.max(0, top), width: 960, height: Math.min(700, bottom - Math.max(0, top)) } })
  }
}
