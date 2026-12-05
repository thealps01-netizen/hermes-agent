// Open the model picker, hover the first model until its options submenu is open, and shoot both
// menus together (SHOT, default picker-open).
export default async ({ page, log, shot }) => {
  await page.keyboard.press('Escape')
  await page.locator('[data-slot="composer-root"] button').filter({ hasText: /model/i }).first().click()
  await page.waitForTimeout(700)
  const row = page.locator('[data-slot="model-catalog-menu"] [aria-haspopup="menu"]').first()
  // Hermes opens the active row's options with ArrowRight from the search field (caret at the end);
  // hover alone is unreliable while the field holds focus (rows cancel pointermove then).
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(500)
  for (let i = 0; i < 3 && !(await page.locator('[data-slot="dropdown-menu-sub-content"]').count()); i++) {
    await row.hover()
    await page.mouse.move(...(await row.boundingBox().then(b => [b.x + 60, b.y + b.height / 2])))
    await page.waitForTimeout(700)
  }
  await page.waitForTimeout(400)
  const boxes = await page.evaluate(() => [...document.querySelectorAll('[data-slot="dropdown-menu-content"], [data-slot="dropdown-menu-sub-content"]')].map(e => e.getBoundingClientRect()).map(b => [b.left, b.top, b.right, b.bottom]))
  log(`menus open: ${boxes.length}`)
  const x = Math.min(...boxes.map(b => b[0])) - 16, y = Math.min(...boxes.map(b => b[1])) - 16
  await shot(process.env.SHOT || 'picker-open', { clip: { x, y, width: Math.max(...boxes.map(b => b[2])) - x + 16, height: Math.max(...boxes.map(b => b[3])) - y + 16 } })
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
}
