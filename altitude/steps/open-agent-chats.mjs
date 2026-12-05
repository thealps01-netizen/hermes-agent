// Show the chats of the agent card named AGENT (default Hermes) in the chat list: close any open
// menu, list the card's controls, then press the card's own disclosure (aria-expanded, no popup).
export default async ({ page, log }) => {
  const agent = process.env.AGENT || 'Hermes'
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  log(await page.evaluate(name => {
    const card = [...document.querySelectorAll('[data-slot="agent-group"]')].find(g => g.textContent.includes(name))
    if (!card) return 'no card'
    return [...card.querySelectorAll('button, [role="button"], [aria-expanded]')].slice(0, 10).map(b => `${b.tagName} label="${b.getAttribute('aria-label')}" expanded=${b.getAttribute('aria-expanded')} popup=${b.getAttribute('aria-haspopup')} slot=${b.dataset.slot} cls=${(b.className || '').toString().slice(0, 40)}`).join('\n')
  }, agent))
  const toggle = page.locator('[data-slot="agent-group"]').filter({ hasText: agent }).first().locator('[aria-expanded]:not([aria-haspopup])').first()
  if (await toggle.count()) {
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
    await page.waitForTimeout(800)
    log(`toggle now ${await toggle.getAttribute('aria-expanded')}`)
  }
}
