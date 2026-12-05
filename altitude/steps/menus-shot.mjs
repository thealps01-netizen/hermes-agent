// Shoot the other menus that share the menu look: the rail's Settings menu and a chat row's context menu.
export default async ({ page, log, shot }) => {
  const p = process.env.PREFIX || 'menus'
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
  await page.waitForTimeout(600)
  const m = await page.locator('.portal-rail-popover, [data-slot="portal-settings-menu"]').first().boundingBox()
  if (m) await shot(`${p}-settings`, { clip: { x: Math.max(0, m.x - 12), y: Math.max(0, m.y - 12), width: m.width + 24, height: m.height + 24 } })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  const row = page.locator('.portal-session-row, [data-slot="session-row"]').first()
  if (await row.count()) {
    await row.click({ button: 'right' })
    await page.waitForTimeout(600)
    const c = await page.locator('[data-slot="context-menu-content"], [data-slot="dropdown-menu-content"]').first().boundingBox()
    if (c) { await page.mouse.move(c.x + 40, c.y + 60); await page.waitForTimeout(250); await shot(`${p}-context`, { clip: { x: c.x - 12, y: c.y - 12, width: c.width + 24, height: c.height + 24 } }) }
    log(`context menu: ${!!c}`)
    await page.keyboard.press('Escape')
  } else log('no chat row to right-click')
}
