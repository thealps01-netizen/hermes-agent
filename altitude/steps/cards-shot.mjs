export default async ({ page, shot, log }) => {
  const first = page.locator('[data-slot="agent-heading"]').first()
  await first.waitFor({ timeout: 15000 })
  const box = await page.locator('.portal-sidebar').first().boundingBox()
  log(await page.evaluate(() => [...document.querySelectorAll('[data-slot="agent-heading"]')].map(e => `${e.dataset.agentCover} active=${e.hasAttribute('data-active-agent')} ${e.textContent.trim().slice(0, 14)}`).join('\n')))
  await shot(process.env.SHOT || 'cards', { clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 700) } })
}
