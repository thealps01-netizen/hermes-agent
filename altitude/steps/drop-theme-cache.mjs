// Drop the sandbox app's cached backend themes (localStorage) and reload, so the next boot paints
// the skins as installed rather than a stale copy.
export default async ({ page, log }) => {
  await page.evaluate(() => localStorage.removeItem('hermes-desktop-backend-themes-v1'))
  await page.reload()
  await page.waitForTimeout(9000)
  log(await page.evaluate(() => { const v = localStorage.getItem('hermes-desktop-backend-themes-v1') || ''; return `refetched len=${v.length} oldBadge=${v.includes('23px')} dayInk=${v.includes('#2a3f7a')}` }))
}
