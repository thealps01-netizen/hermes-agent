// The rail's customize flow: shoot the rail (rail-<SHOT>.png), open the "+" panel and shoot it
// (rail-<SHOT>-panel.png), remove the first removable page and check it left the rail, add it back,
// and right-click a plugin page to shoot its menu (rail-<SHOT>-menu.png). Leaves the rail as it found it.
export default async ({ page, log }) => {
  const nav = page.locator('[data-slot="global-nav"]')
  const rail = await nav.boundingBox()
  const name = process.env.SHOT ?? 'now'
  const rows = async () => nav.locator('.portal-nav-row').evaluateAll(els => els.map(e => e.getAttribute('aria-label')))
  log(`rail: ${(await rows()).join(' | ')}`)
  await page.mouse.move(900, 700)
  await page.screenshot({ path: `.altitude-sandbox/shots/rail-${name}.png`, clip: { x: rail.x, y: rail.y, width: rail.width + 8, height: rail.height } })
  const plus = page.locator('[data-slot="rail-customize"]')
  if (!(await plus.count())) return log('no customize button')
  await plus.click()
  await page.waitForTimeout(400)
  const panel = page.locator('.portal-rail-panel')
  const pb = await panel.boundingBox()
  await page.screenshot({ path: `.altitude-sandbox/shots/rail-${name}-panel.png`, clip: { x: rail.x, y: Math.max(0, pb.y - 8), width: pb.x + pb.width + 16 - rail.x, height: pb.height + 16 } })
  log(`panel rows: ${(await panel.locator('.portal-rail-panel-name').allInnerTexts()).join(' | ')}`)
  const remove = panel.locator('button[aria-label^="Remove from rail"]').last()
  const label = (await remove.getAttribute('aria-label')).replace(/^Remove from rail: /, '')
  await remove.click()
  await page.waitForTimeout(300)
  log(`removed ${label}: on rail now? ${(await rows()).includes(label)}; offered back: ${await panel.locator(`button[aria-label="Add: ${label}"]`).count()}`)
  await page.screenshot({ path: `.altitude-sandbox/shots/rail-${name}-removed.png`, clip: { x: rail.x, y: Math.max(0, pb.y - 8), width: pb.x + pb.width + 16 - rail.x, height: pb.height + 80 } })
  await panel.locator(`button[aria-label="Add: ${label}"]`).click()
  await page.waitForTimeout(300)
  log(`added back: ${(await rows()).includes(label)}`)
  await page.keyboard.press('Escape')
  // A plugin page when one is installed, else a core page (the sandbox loads no plugins).
  const pluginRow = (await nav.locator('[data-slot="rail-plugins"] .portal-nav-row').count())
    ? nav.locator('[data-slot="rail-plugins"] .portal-nav-row').first()
    : nav.locator('.portal-nav-row[aria-label="Library"]')
  if (await pluginRow.count()) {
    await pluginRow.click({ button: 'right' })
    await page.waitForTimeout(400)
    log(`menu: ${(await page.locator('[role="menu"] [role^="menuitem"]').allInnerTexts()).join(' | ')}`)
    const mb = await page.locator('[role="menu"]').first().boundingBox()
    await page.screenshot({ path: `.altitude-sandbox/shots/rail-${name}-menu.png`, clip: { x: rail.x, y: Math.max(0, mb.y - 40), width: mb.x + mb.width + 16 - rail.x, height: mb.height + 60 } })
    await page.keyboard.press('Escape')
  }
}
