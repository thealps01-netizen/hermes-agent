// Open the last turn trace if it is folded (click its header), and move the pointer away.
export default async ({ page, log }) => {
  const head = page.locator('[data-slot="aui_response-group"] [data-slot="turn-trace-head"]').last()
  if (!(await head.count())) return log('no trace')
  if ((await head.getAttribute('aria-expanded')) === 'false') await head.click()
  await page.mouse.move(2, 2)
  await page.waitForTimeout(500)
  log(`trace open: ${await head.getAttribute('aria-expanded')}`)
}
