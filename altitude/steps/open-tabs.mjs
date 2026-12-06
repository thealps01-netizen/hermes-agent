// Open the first N (default 3) chat rows in the sidebar as tabs, through each row's context menu
// ("Open in new tab"), so a tab strip holds several chat tabs. Reports the tabs afterwards.
export default async ({ page, log }) => {
  const n = Number(process.env.N || 3)
  const rows = page.locator('.portal-sidebar .portal-session-row, .portal-sidebar [data-slot="session-row"]')
  const count = Math.min(n, await rows.count())
  for (let i = 0; i < count; i++) {
    await rows.nth(i).click({ button: 'right' })
    await page.waitForTimeout(300)
    const item = page.getByRole('menuitem', { name: /open in new tab/i }).first()
    if (await item.count()) await item.click()
    else await page.keyboard.press('Escape')
    await page.waitForTimeout(700)
  }
  await page.mouse.move(5, 5)
  log(await page.evaluate(() => [...document.querySelectorAll('[data-zone-tabstrip]')].map((s, i) =>
    `strip ${i}: ` + [...s.querySelectorAll('[role="tab"]')].map(t => `${t.getAttribute('aria-selected') === 'true' ? '*' : ''}${t.textContent.trim().slice(0, 18)}`).join(' | ')).join('\n')))
}
