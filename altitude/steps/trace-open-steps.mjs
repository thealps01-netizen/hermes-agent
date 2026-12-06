// Open the last trace and every tool step in it (not the thought, so its peek stays on the row), for a
// contrast pass over the trace's wells and its peek.
export default async ({ page, log }) => {
  const head = page.locator('[data-slot="aui_response-group"] [data-slot="turn-trace-head"]').last()
  if ((await head.count()) && (await head.getAttribute('aria-expanded')) === 'false') await head.click()
  const toggles = page.locator('[data-slot="aui_response-group"]').last().locator('[data-tool-row] [data-slot="disclosure-row-toggle"]')
  for (let i = 0; i < (await toggles.count()); i++) {
    const t = toggles.nth(i)
    if ((await t.getAttribute('aria-expanded')) !== 'true') await t.click().catch(() => {})
  }
  await page.mouse.move(2, 2)
  await page.waitForTimeout(400)
  log(`opened ${await toggles.count()} steps`)
}
