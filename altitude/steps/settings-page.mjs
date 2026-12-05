// Open Settings → <ITEM> from the rail's settings menu and shoot the window.
export default async ({ page, shot, log }) => {
  const item = process.env.ITEM || 'Appearance'
  if (!(await page.locator('[data-slot="portal-settings-menu"]').count())) {
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
    await page.waitForTimeout(500)
  }
  await page.locator('[data-slot="portal-settings-menu"]').getByText(item, { exact: true }).first().click()
  await page.waitForTimeout(Number(process.env.WAIT || 1800))
  log(await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-slot]')].map(e => e.dataset.slot).filter(s => /setting|card|switch|select|input|toggle|segment|nav|disclosure/.test(s)))].join(' ')))
  await shot(process.env.SHOT || `settings-${item.toLowerCase().replace(/\W+/g, '-')}`)
}
