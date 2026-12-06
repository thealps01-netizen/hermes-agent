// Click the agent card named AGENT (default researcher) and film the sidebar's agent cards: frames every
// 120ms for 1.8s as cards-NN.png, then report each card's mean brightness and red excess on the painting
// side (the right third, away from the text veil) for the last frame, plus the peak red excess seen in
// any frame (how red the cards turn while switching).
export default async ({ page, log, shot }) => {
  const name = process.env.AGENT || 'researcher'
  const box = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.portal-sidebar [data-slot="agent-heading"]')].map(e => e.getBoundingClientRect())
    const top = Math.min(...cards.map(b => b.top)); const bottom = Math.max(...cards.map(b => b.bottom))
    const b = cards[0]
    return { x: b.left - 8, y: Math.max(0, top - 8), width: b.width + 16, height: Math.min(innerHeight - top, bottom - top + 16) }
  })
  await page.locator(`[data-slot="agent-group"][aria-label^="${name}"] [data-slot="agent-heading"]`).first().click({ position: { x: 40, y: 20 } })
  await page.mouse.move(5, 5)
  const frames = []
  for (let i = 0; i < 15; i++) {
    frames.push(await shot(`cards-${String(i).padStart(2, '0')}`, { clip: box, scale: 'css' }))
    await page.waitForTimeout(120)
  }
  log(await page.evaluate(() => [...document.querySelectorAll('.portal-sidebar [data-slot="agent-heading"]')].map(e => {
    const b = e.getBoundingClientRect()
    return `${e.closest('[data-slot="agent-group"]')?.getAttribute('aria-label')?.split(',')[0]} active=${e.hasAttribute('data-active-agent')} y=${Math.round(b.top)}..${Math.round(b.bottom)}`
  }).join('\n')))
  log(`box ${JSON.stringify(box)} frames ${frames.length}`)
}
