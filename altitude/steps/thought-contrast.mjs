// For altitude/thought-contrast.py: open the last trace, save a strip of the card beside the thought
// preview (.altitude-sandbox/shots/thought-bg.png; the page under the card can be an image, so its
// colour comes from pixels) and print the preview text's computed colour.
export default async ({ page, log }) => {
  const head = page.locator('[data-turn-trace]').last().locator('[data-slot="turn-trace-head"]')
  if ((await head.getAttribute('aria-expanded')) === 'false') { await head.click(); await page.waitForTimeout(400) }
  const preview = page.locator('[data-turn-trace] [data-slot="aui_thinking-disclosure"] > [data-preview]').last()
  await page.mouse.move(5, 5)
  const b = await preview.boundingBox()
  await page.screenshot({ path: '.altitude-sandbox/shots/thought-bg.png', clip: { x: b.x + b.width - 30, y: b.y + b.height - 4, width: 20, height: 3 } })
  log(`thought text ${await preview.evaluate(el => getComputedStyle(el).color)}`)
}
