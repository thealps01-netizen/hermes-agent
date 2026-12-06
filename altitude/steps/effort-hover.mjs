// The effort pill's menu: open it, hover each item in turn and measure the hover fill against the
// item's visible content (the ladder bars and the label), printing the four margins per item and
// shooting the open menu with the last item hovered (effort-menu-<SHOT>.png). Also measures the pill
// itself under hover.
export default async ({ page, log }) => {
  const pill = page.locator('[data-testid="reasoning-pill"]')
  await pill.waitFor({ timeout: 15000 })
  const measure = el => el.evaluate(node => {
    const fill = node.getBoundingClientRect()
    const parts = [...node.querySelectorAll('*')].filter(e => {
      if (!e.getClientRects().length) return false
      const s = getComputedStyle(e)
      if (s.visibility === 'hidden' || Number(s.opacity) === 0) return false
      const isText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      return isText || e.tagName === 'svg' || e.tagName === 'I' || e.dataset.slot === 'effort-ladder' || (e.parentElement?.dataset.slot === 'effort-ladder')
    })
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity
    for (const p of parts) {
      let box = p.getBoundingClientRect()
      const isText = [...p.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (isText) { const range = document.createRange(); range.selectNodeContents(p); box = range.getBoundingClientRect() }
      l = Math.min(l, box.left); r = Math.max(r, box.right); t = Math.min(t, box.top); b = Math.max(b, box.bottom)
    }
    const s = getComputedStyle(node)
    return `"${node.innerText.trim().replace(/\s+/g, ' ').slice(0, 24)}" fill ${fill.width.toFixed(1)}x${fill.height.toFixed(1)} bg=${s.backgroundColor} l${(l - fill.left).toFixed(1)} r${(fill.right - r).toFixed(1)} t${(t - fill.top).toFixed(1)} b${(fill.bottom - b).toFixed(1)}`
  })
  await pill.hover()
  await page.waitForTimeout(250)
  log('pill: ' + await measure(pill))
  await pill.click()
  await page.waitForTimeout(400)
  const items = page.locator('[role="menu"] [role^="menuitem"]')
  const n = await items.count()
  const menu = await page.locator('[role="menu"]').first().boundingBox()
  for (let i = 0; i < n; i++) {
    await items.nth(i).hover()
    await page.waitForTimeout(250)
    log(await measure(items.nth(i)))
    // Each effort bar hovered (the radio items after the Thinking row), for a look at the fill.
    if ((await items.nth(i).getAttribute('role')) === 'menuitemradio') {
      await page.screenshot({ path: `.altitude-sandbox/shots/effort-menu-${process.env.SHOT ?? 'now'}-${i}.png`, clip: { x: menu.x, y: menu.y + menu.height - 70, width: menu.width, height: 70 } })
    }
  }
  await page.screenshot({ path: `.altitude-sandbox/shots/effort-menu-${process.env.SHOT ?? 'now'}.png`, clip: { x: menu.x - 12, y: menu.y - 12, width: menu.width + 24, height: menu.height + 24 } })
  await page.keyboard.press('Escape')
}
