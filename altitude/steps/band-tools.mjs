// Shoot the title band (band-<SHOT>.png), print what it holds, then open the live status list and the
// title's menu and shoot each (band-<SHOT>-live.png, band-<SHOT>-menu.png).
export default async ({ page, log }) => {
  const band = page.locator('[data-slot="portal-title-band"]')
  const b = await band.boundingBox()
  if (!b) return log('no band')
  const name = process.env.SHOT ?? 'now'
  log(await band.evaluate(el => [...el.querySelectorAll('button')].map(x => `${x.getAttribute('aria-label') || x.innerText.trim().replace(/\s+/g, ' ')}${x.disabled ? ' (disabled)' : ''}`).join(' | ')))
  await page.mouse.move(700, 600)
  await page.screenshot({ path: `.altitude-sandbox/shots/band-${name}.png`, clip: { x: 0, y: 0, width: b.width, height: b.height + 2 } })
  const live = page.locator('[data-slot="portal-band-live"]')
  if (await live.count()) {
    await live.click()
    await page.waitForTimeout(400)
    const lb = await page.locator('.portal-band-live-list').boundingBox()
    await page.screenshot({ path: `.altitude-sandbox/shots/band-${name}-live.png`, clip: { x: lb.x - 16, y: 0, width: lb.width + 32, height: lb.y + lb.height + 16 } })
    log(`live list: ${(await page.locator('.portal-band-live-row').allInnerTexts()).map(t => t.replace(/\s+/g, ' ')).join(' | ')}`)
    await page.keyboard.press('Escape')
  } else log('no live pill')
  const title = page.locator('[data-slot="portal-title-band-title"]')
  if (await title.count()) {
    await title.click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: `.altitude-sandbox/shots/band-${name}-menu.png`, clip: { x: 0, y: 0, width: 640, height: 420 } })
    log(`title menu: ${(await page.locator('[role="menu"] [role^="menuitem"]').allInnerTexts()).join(' | ')}`)
    await page.keyboard.press('Escape')
  }
}
