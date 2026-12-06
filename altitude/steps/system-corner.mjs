// The rail's system corner: confirm the status bar is gone, shoot the rail foot (corner-<SHOT>.png),
// open the corner and shoot its panel (corner-<SHOT>-panel.png), listing the readouts it holds.
export default async ({ page, log }) => {
  log(`status bar on screen: ${await page.locator('[data-slot="portal-status-bar"]').count()}`)
  const corner = page.locator('[data-slot="portal-system-corner"]')
  if (!(await corner.count())) return log('no system corner')
  log(`tone: ${await corner.getAttribute('data-tone')}`)
  const nav = await page.locator('[data-slot="global-nav"]').boundingBox()
  const name = process.env.SHOT ?? 'now'
  await page.mouse.move(900, 700)
  await page.screenshot({ path: `.altitude-sandbox/shots/corner-${name}.png`, clip: { x: nav.x, y: nav.y + nav.height - 220, width: nav.width + 8, height: 220 } })
  await corner.click()
  await page.waitForTimeout(1500)
  const panel = page.locator('.portal-system-corner-panel')
  const pb = await panel.boundingBox()
  log(`readouts: ${(await panel.locator('button, [role="button"], span[data-slot]').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 30).join(' | ')}`)
  await page.screenshot({ path: `.altitude-sandbox/shots/corner-${name}-panel.png`, clip: { x: nav.x, y: Math.max(0, pb.y - 8), width: pb.x + pb.width + 16 - nav.x, height: pb.height + 16 } })
  await page.keyboard.press('Escape')
}
