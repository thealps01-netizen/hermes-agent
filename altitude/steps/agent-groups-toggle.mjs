// Toggle the sidebar's agent groups a few times (collapse, expand), so cards move under the pointer-free
// sidebar, then save corners-after-toggle.png. Leftover paint from a moved card shows in that shot.
export default async ({ page, log }) => {
  const names = (process.env.OPEN ?? 'emh,Hermes').split(',')
  for (let round = 0; round < 3; round++) {
    for (const name of names) {
      const card = page.locator('.portal-sidebar [data-slot="agent-heading"]').filter({ hasText: name }).first()
      const toggle = card.getByRole('button', { name: /^(Expand|Collapse):/ })
      if (await toggle.count()) await toggle.click()
      await page.waitForTimeout(350)
    }
  }
  await page.mouse.move(900, 600)
  await page.waitForTimeout(1300)
  await page.screenshot({ path: '.altitude-sandbox/shots/corners-after-toggle.png' })
  log(await page.evaluate(() => [...document.querySelectorAll('.portal-sidebar [data-slot="agent-heading"]')].map(c => `${c.innerText.split('\n')[0]} top ${c.getBoundingClientRect().top | 0}`).join(' · ')))
}
