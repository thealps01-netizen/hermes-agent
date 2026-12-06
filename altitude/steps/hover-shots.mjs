// Hover each named control and shoot it with a 10px margin as <SHOT_PREFIX>-<n>.png. Controls are
// matched by accessible name prefix (aria-label or text): NAMES="Command palette|New chat in|Load more".
export default async ({ page, log, shot }) => {
  const names = (process.env.NAMES || '').split('|').filter(Boolean)
  const prefix = process.env.SHOT_PREFIX || 'hover-shot'
  let n = 0
  for (const name of names) {
    const el = page.locator(`[aria-label^="${name}"], button:has-text("${name}")`).filter({ visible: true }).first()
    const box = await el.boundingBox().catch(() => null)
    if (!box) { log(`${name}: not found`); continue }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(300)
    await shot(`${prefix}-${++n}`, { clip: { x: Math.max(0, box.x - 10), y: Math.max(0, box.y - 10), width: box.width + 20, height: box.height + 20 } })
    log(`${n}. ${name}`)
  }
  await page.mouse.move(2, 2)
}
