// Visit every item of the rail's Settings menu and shoot each page (settings-tour-<n>.png).
export default async ({ page, shot, log }) => {
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
  await page.waitForTimeout(500)
  const names = (await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').allTextContents()).map(s => s.trim()).filter(Boolean)
  await page.keyboard.press('Escape')
  log('items', names.join(' | '))
  for (const [i, name] of names.entries()) {
    if (/search/i.test(name)) continue
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
    await page.waitForTimeout(400)
    await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').filter({ hasText: name }).first().click()
    await page.waitForTimeout(1600)
    await page.mouse.move(5, 5)
    await shot(`${process.env.PREFIX || 'tour'}-${i}`)
  }
}
