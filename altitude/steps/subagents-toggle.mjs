// Press the first subagent group's toggle (open ↔ closed) and report the group's state.
export default async ({ page, log }) => {
  await page.locator('[data-slot="session-subagents-toggle"]').first().click()
  await page.mouse.move(700, 500)
  await page.waitForTimeout(400)
  log(`open=${await page.locator('[data-slot="session-subagents"]').first().getAttribute('data-open')}`)
}
