// Open the model picker and hover its group heading HEADING (default "Custom endpoint"): report the
// heading's background, shadow and opacity at rest and under the pointer.
export default async ({ page, log }) => {
  const name = process.env.HEADING || 'Custom endpoint'
  await page.locator("[data-portal-composer] [data-testid='model-pill']").first().click()
  await page.waitForTimeout(600)
  const el = page.locator("[role='menu'] [role='menuitem']").filter({ hasText: new RegExp(`^\\s*${name}`, 'i') }).first()
  const read = () => el.evaluate(e => { const c = getComputedStyle(e); return `bg=${c.backgroundColor} img=${c.backgroundImage.slice(0, 30)} shadow=${c.boxShadow.slice(0, 40)} opacity=${c.opacity} color=${c.color} slot=${e.dataset.slot} cls=${String(e.className).slice(0, 80)}` })
  await page.mouse.move(2, 2)
  await page.waitForTimeout(300)
  log('rest  ' + await read())
  const box = await el.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.waitForTimeout(400)
  log('hover ' + await read())
  await page.keyboard.press('Escape')
}
