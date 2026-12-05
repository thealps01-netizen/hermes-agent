// Shoot the remaining surfaces: a new empty chat, the Ctrl+K palette, an agent card's context menu,
// and a chat answer with a code block (the mock echoes a fenced block back).
export default async ({ page, shot, log }) => {
  const prefix = process.env.PREFIX || 'misc'
  await page.keyboard.press('Escape')
  await page.locator('[data-slot="global-nav"]').getByText('Chats', { exact: true }).first().click()
  await page.waitForTimeout(800)
  // Chats also shows or hides the chat list: press it again when the list stayed hidden.
  if (!(await page.locator('[data-slot="agent-heading"]').count())) {
    await page.locator('[data-slot="global-nav"]').getByText('Chats', { exact: true }).first().click()
    await page.waitForTimeout(800)
  }

  // 1. New empty chat with Hermes.
  await page.getByRole('button', { name: 'New chat with this agent: Hermes' }).first().click({ force: true })
  await page.waitForTimeout(1500)
  await page.mouse.move(5, 5)
  await shot(`${prefix}-newchat`)

  // 2. Command palette.
  await page.locator('[contenteditable="true"], textarea').first().click()
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(800)
  await shot(`${prefix}-palette`)
  log('palette', await page.locator('[role="dialog"], [cmdk-root]').count())
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)

  // 3. Context menu on an agent card.
  const card = page.locator('[data-slot="agent-heading"]').nth(1)
  await card.click({ button: 'right' })
  await page.waitForTimeout(500)
  const b = await card.boundingBox()
  await shot(`${prefix}-context`, { clip: { x: b.x, y: b.y - 10, width: 520, height: 560 } })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)

  // 4. An answer with code.
  await page.locator('[contenteditable="true"], textarea').first().click()
  await page.keyboard.type('Bir Python örneği ver:\n', { delay: 4 })
  await page.keyboard.type('```python\ndef hermes(x):\n    return x * 2\n```', { delay: 2 })
  await page.keyboard.press('Control+Enter').catch(() => {})
  await page.keyboard.press('Enter')
  await page.waitForTimeout(3500)
  await page.mouse.move(5, 5)
  await shot(`${prefix}-code`)
  log('code blocks', await page.locator('pre').count())
}
