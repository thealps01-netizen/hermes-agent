// Shoot the last assistant turn's run cards (every [data-tool-group] and [data-delegate-card]) as one
// clip (SHOT, default turn-cards) and print each card's box, state and first line.
export default async ({ page, log, shot }) => {
  await page.mouse.move(5, 500)
  const r = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-tool-group], [data-delegate-card]')]
    if (!cards.length) return null
    const last = cards.at(-1); const turn = last.closest('[data-message-id], [data-role="assistant"], article') || last.parentElement
    const mine = cards.filter(c => turn.contains(c))
    mine[0].scrollIntoView({ block: 'center' })
    const boxes = mine.map(c => c.getBoundingClientRect())
    return { text: mine.map((c, i) => `${c.hasAttribute('data-delegate-card') ? 'delegate' : 'group'} open=${c.hasAttribute('data-tool-group-open')} live=${c.hasAttribute('data-tool-group-live')} rows=${c.querySelectorAll('[data-tool-row]').length} ${Math.round(boxes[i].width)}x${Math.round(boxes[i].height)} "${c.textContent.trim().slice(0, 60)}"`).join('\n'), clip: [Math.min(...boxes.map(b => b.left)) - 16, Math.min(...boxes.map(b => b.top)) - 16, Math.max(...boxes.map(b => b.right)) + 16, Math.max(...boxes.map(b => b.bottom)) + 16] }
  })
  if (!r) return log('no run cards')
  log(r.text)
  const [x0, y0, x1, y1] = await page.evaluate(() => { const cards = [...document.querySelectorAll('[data-tool-group], [data-delegate-card]')]; const last = cards.at(-1); const turn = last.closest('[data-message-id], [data-role="assistant"], article') || last.parentElement; const bs = cards.filter(c => turn.contains(c)).map(c => c.getBoundingClientRect()); return [Math.min(...bs.map(b => b.left)) - 16, Math.min(...bs.map(b => b.top)) - 16, Math.max(...bs.map(b => b.right)) + 16, Math.max(...bs.map(b => b.bottom)) + 16] })
  await shot(process.env.SHOT || 'turn-cards', { clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } })
}
