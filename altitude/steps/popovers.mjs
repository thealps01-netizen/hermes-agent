// Our popovers, open one at a time: the rail's customize panel, the system corner, the band's live
// list and a routine's peek. For each: whether an arrow is drawn, the panel's box, and a shot
// (pop-<SHOT>-<name>.png) with the trigger in frame. Also shoots the rail's foot (pop-<SHOT>-rail.png).
export default async ({ page, log }) => {
  const name = process.env.SHOT ?? 'now'
  await page.mouse.move(900, 700)
  const nav = await page.locator('[data-slot="global-nav"]').boundingBox()
  await page.screenshot({ path: `.altitude-sandbox/shots/pop-${name}-rail.png`, clip: { x: nav.x, y: nav.y + nav.height - 230, width: nav.width + 4, height: 230 } })
  const cases = [
    ['rail', '[data-slot="rail-customize"]'],
    ['corner', '[data-slot="portal-system-corner"]'],
    ['live', '[data-slot="portal-band-live"]'],
    ['routine', '[data-slot="routine-peek-row"]']
  ]
  for (const [key, sel] of cases) {
    const trigger = page.locator(sel).first()
    if (!(await trigger.count())) { log(`${key}: no trigger`); continue }
    await trigger.click()
    await page.waitForTimeout(500)
    const pop = page.locator('[data-slot="popover-content"]').last()
    if (!(await pop.count())) { log(`${key}: nothing opened`); await page.keyboard.press('Escape'); continue }
    const arrows = await pop.locator('[data-slot="popover-arrow"]').count()
    const pb = await pop.boundingBox(), tb = await trigger.boundingBox()
    log(`${key}: variant=${await pop.getAttribute('data-variant')} arrows=${arrows} box ${pb.width | 0}x${pb.height | 0}`)
    const x = Math.max(0, Math.min(pb.x, tb.x) - 12), y = Math.max(0, Math.min(pb.y, tb.y) - 12)
    const r = Math.max(pb.x + pb.width, tb.x + tb.width) + 12, b = Math.max(pb.y + pb.height, tb.y + tb.height) + 12
    await page.screenshot({ path: `.altitude-sandbox/shots/pop-${name}-${key}.png`, clip: { x, y, width: r - x, height: b - y } })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(250)
  }
}
