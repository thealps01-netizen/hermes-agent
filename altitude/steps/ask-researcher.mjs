// Open a new chat on the researcher card itself and send the clarify trigger (needs-input state).
export default async ({ page, log }) => {
  const card = page.locator('[data-slot="agent-group"][aria-label^="researcher"] [data-slot="agent-heading"]')
  await card.hover()
  await page.waitForTimeout(300)
  await card.getByRole('button', { name: /New chat with this agent/ }).click()
  await page.waitForTimeout(1200)
  await page.locator('[contenteditable="true"], textarea').first().click()
  await page.keyboard.type('Omnigraph ile ikinci beyin E2E_BLOCKING_CLARIFY_TRIGGER', { delay: 8 })
  await page.keyboard.press('Escape')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(6000)
  log(await page.evaluate(() => [...document.querySelectorAll('[data-slot="agent-group"]')].map(g => g.getAttribute('aria-label') + ': ' + [...g.querySelectorAll('.portal-session-title, [data-session-key]')].map(r => r.textContent.trim().slice(0, 40)).join(' | ')).join('\n')))
}
