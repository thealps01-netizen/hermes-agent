// Start a new chat with AGENT (default Hermes) and send TEXT as one message.
export default async ({ page, log }) => {
  const agent = process.env.AGENT || 'Hermes'
  const text = process.env.TEXT || 'E2E_SIDEBAR_TRIGGER'
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: `New chat with this agent: ${agent}` }).first().click({ force: true })
  await page.waitForTimeout(1200)
  await page.locator('[contenteditable="true"], textarea').first().click()
  await page.keyboard.type(text, { delay: 3 })
  await page.keyboard.press('Enter')
  log(`sent → ${agent}: ${text}`)
}
