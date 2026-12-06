// The composer's chat readouts (--portal-composer-status): shoot the composer (cstat-<SHOT>.png), list
// its tool row, open the Context popover and shoot it (cstat-<SHOT>-ctx.png) listing its rows, and
// list what the system corner still holds.
export default async ({ page, log }) => {
  const name = process.env.SHOT ?? 'now'
  await page.mouse.move(900, 500)
  const dock = page.locator('[data-slot="portal-composer-body"]').first()
  const db = await dock.boundingBox()
  log(`tool row: ${(await page.locator('[data-slot="composer-tools"] button').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label') || b.innerText.trim()))).join(' | ')}`)
  await page.screenshot({ path: `.altitude-sandbox/shots/cstat-${name}.png`, clip: { x: db.x - 10, y: db.y - 10, width: db.width + 20, height: db.height + 20 } })
  const pill = page.locator('[data-slot="portal-composer-context"]')
  if (!(await pill.count())) return log('no context pill')
  log(`pill: "${(await pill.innerText()).replace(/\s+/g, ' ')}" bar=${await pill.locator('.portal-composer-context-bar > span').evaluate(e => e.style.inlineSize).catch(() => 'none')}`)
  await pill.click()
  await page.waitForTimeout(700)
  const pop = page.locator('.portal-composer-context-panel')
  const pb = await pop.boundingBox()
  log(`popover: ${(await pop.innerText()).replace(/\s+/g, ' ').slice(0, 300)}`)
  await page.screenshot({ path: `.altitude-sandbox/shots/cstat-${name}-ctx.png`, clip: { x: Math.min(pb.x, db.x) - 10, y: pb.y - 10, width: Math.max(pb.width, 700) + 20, height: db.y + db.height - pb.y + 20 } })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  const corner = page.locator('[data-slot="portal-system-corner"]')
  if (await corner.count()) {
    await corner.click()
    await page.waitForTimeout(1200)
    log(`corner: ${(await page.locator('.portal-system-corner-panel button').evaluateAll(bs => bs.map(b => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))).join(' | ')}`)
    await page.keyboard.press('Escape')
  }
}
