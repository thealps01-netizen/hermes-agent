// Screenshot the visible user message bubble with 12px around it (bubble-<SHOT>.png) and print the
// bubble's box shadow, so a stray edge line can be checked per look. SHOT defaults to the skin name.
export default async ({ page, log }) => {
  await page.mouse.move(900, 700)
  await page.waitForTimeout(300)
  const bubble = page.locator('.composer-human-message:visible').first()
  if (!(await bubble.count())) return log('no user message bubble')
  const b = await bubble.boundingBox()
  const name = process.env.SHOT ?? 'bubble'
  await page.screenshot({ path: `.altitude-sandbox/shots/${name}.png`, clip: { x: b.x - 12, y: b.y - 12, width: b.width + 24, height: Math.min(b.height, 60) + 12 } })
  log(`${name}: shadow ${await bubble.evaluate(e => getComputedStyle(e).boxShadow)}`)
}
