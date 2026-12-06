// The compact header in use: press the Working chip and shoot (head-<SHOT>-pressed.png), release it,
// then open the heading's menu and shoot it (head-<SHOT>-menu.png), and close it. Prints what changed.
export default async ({ page, log }) => {
  const sb = page.locator('.portal-sidebar')
  const box = await sb.boundingBox()
  const name = process.env.SHOT ?? 'head'
  const chip = page.locator('.portal-status-chip[data-status="working"]')
  await chip.click()
  await page.waitForTimeout(300)
  log(`pressed: ${await chip.getAttribute('aria-pressed')}, filter bar: ${await page.locator('[data-slot="portal-sidebar-filter-bar"]').count()}`)
  await page.mouse.move(900, 700)
  await page.screenshot({ path: `.altitude-sandbox/shots/${name}-pressed.png`, clip: { x: box.x, y: box.y, width: box.width, height: 420 } })
  await chip.click()
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: /^Chats: / }).click()
  await page.waitForTimeout(400)
  log(`menu items: ${(await page.locator('[role="menu"] [role^="menuitem"]').allInnerTexts()).join(' | ')}`)
  await page.screenshot({ path: `.altitude-sandbox/shots/${name}-menu.png`, clip: { x: box.x, y: box.y, width: box.width + 140, height: 520 } })
  await page.keyboard.press('Escape')
}
