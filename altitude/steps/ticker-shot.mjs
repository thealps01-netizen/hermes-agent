// Report the status bar's routine readout (state, text, box) and shoot the bar's start (SHOT,
// default ticker). Prints "no ticker" when it is not on screen.
export default async ({ page, log, shot }) => {
  await page.mouse.move(700, 400)
  const r = await page.evaluate(() => {
    const t = document.querySelector('[data-slot="routine-ticker"]')
    if (!t) return null
    const b = t.getBoundingClientRect(); const bar = t.closest('[data-slot="portal-status-bar"]')?.getBoundingClientRect()
    return { text: `state=${t.dataset.state} attention=${t.hasAttribute('data-attention')} "${t.textContent}" x=${Math.round(b.left)} w=${Math.round(b.width)} bar=${bar ? Math.round(bar.left) + '..' + Math.round(bar.right) : '-'}`, box: [b.left, b.top, b.width, b.height] }
  })
  if (!r) return log('no ticker')
  log(r.text)
  const [x, y, , h] = r.box
  await shot(process.env.SHOT || 'ticker', { clip: { x: Math.max(0, x - 40), y: y - 14, width: 560, height: h + 28 }, scale: 'device' })
}
