// Shoot the Chats panel from its title to below the agent cards (SHOT, default sheet).
export default async ({ page, shot }) => {
  await page.mouse.move(900, 500); await page.waitForTimeout(300)
  const b = await page.locator('.portal-sidebar, [data-slot="sidebar"]').first().boundingBox()
  await shot(process.env.SHOT || 'sheet', { clip: { x: b.x, y: b.y, width: b.width, height: Math.min(b.height, 560) } })
}
