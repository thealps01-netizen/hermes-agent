// Hover a closed agent card (AGENT, default emh) and shoot it at rest and hovered, side by side
// (card-hover-<SHOT>-rest.png / -hover.png), once the painting's transition has settled.
export default async ({ page, log }) => {
  const name = process.env.AGENT || 'emh'
  const card = page.locator(`[data-slot="agent-group"][aria-label^="${name}"] [data-slot="agent-heading"]`)
  const b = await card.boundingBox()
  const clip = { x: b.x - 6, y: b.y - 6, width: b.width + 12, height: b.height + 12 }
  const shotName = process.env.SHOT ?? 'now'
  await page.mouse.move(900, 700); await page.waitForTimeout(1300)
  await page.screenshot({ path: `.altitude-sandbox/shots/card-hover-${shotName}-rest.png`, clip })
  await card.hover(); await page.waitForTimeout(600)
  await page.screenshot({ path: `.altitude-sandbox/shots/card-hover-${shotName}-hover.png`, clip })
  log(`active=${await card.getAttribute('data-active-agent') !== null}`)
}
