// Agent switch, frame by frame: click an agent card and shoot the card stack as the new card comes
// into light (sunrise) and the old one goes dark (sunset).
export default async ({ page, shot, log }) => {
  const name = process.env.AGENT || 'emh'
  const stack = page.locator('[data-slot="agent-heading"]')
  await stack.first().waitFor({ timeout: 15000 })
  const first = await stack.first().boundingBox()
  const last = await stack.last().boundingBox()
  const clip = { x: first.x - 6, y: first.y - 6, width: first.width + 12, height: last.y + last.height - first.y + 12 }
  await page.locator(`[data-slot="agent-group"][aria-label^="${name}"] .portal-agent-chat`).click()
  const t0 = Date.now()
  for (const t of [0, 250, 600, 1000, 1600, 2600]) {
    while (Date.now() - t0 < t) await page.waitForTimeout(5)
    await shot(`switch-${t}`, { clip })
  }
  log(await page.evaluate(() => [...document.querySelectorAll('[data-slot="agent-heading"]')].map(e => `${e.textContent.trim().slice(0, 10)} active=${e.hasAttribute('data-active-agent')} leaving=${e.hasAttribute('data-leaving-agent')}`).join('\n')))
}
