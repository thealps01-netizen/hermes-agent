// Collapse the redesign's status bar with its own toggle (Hermes' persisted preference, sandbox only),
// then list the rail's foot buttons, so the System entry can be found. OPEN=1 opens the bar again.
export default async ({ page, log }) => {
  const toggle = page.locator('[data-slot="portal-status-bar-toggle"]')
  if (!(await toggle.count())) return log('no status bar toggle (simple mode?)')
  const open = (await toggle.getAttribute('aria-expanded')) === 'true'
  const want = process.env.OPEN === '1'
  if (open !== want) await toggle.click()
  await page.waitForTimeout(500)
  log(`bar open: ${(await toggle.getAttribute('aria-expanded'))}`)
  log(await page.evaluate(() => {
    const rail = document.querySelector('[data-slot="simplified-navigation"], nav')
    const buttons = [...document.querySelectorAll('nav button, [data-slot*="rail"] button')]
    return buttons.map(b => { const r = b.getBoundingClientRect(); return `${(b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 30)} @${r.left | 0},${r.top | 0} slot=${b.dataset.slot || ''}` }).filter(s => !s.startsWith(' @')).slice(-14).join('\n')
  }))
}
