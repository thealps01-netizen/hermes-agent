// Make sure the chat list (with agent cards) is showing.
export default async ({ page, log }) => {
  const visible = async () => (await page.locator('[data-slot="agent-heading"]').first().boundingBox())?.width > 40
  if (!(await visible())) { await page.locator('[data-slot="global-nav"]').getByText('Chats', { exact: true }).first().click(); await page.waitForTimeout(900) }
  log('cards visible', await visible())
}
