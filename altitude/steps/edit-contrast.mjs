// Open the edit box of the first visible user message and print the text field's colour against the box's
// ground with their contrast, plus every control inside the box; saves edit-<SHOT>.png. Closes it after.
export default async ({ page, log }) => {
  const msg = page.locator('[data-slot="aui_user-message-root"]:visible').first()
  if (!(await msg.count())) return log('no user message')
  await msg.hover()
  await page.waitForTimeout(300)
  await msg.getByRole('button', { name: /^edit/i }).last().click()
  await page.waitForTimeout(500)
  log(await page.evaluate(() => {
    const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(') ? m.slice(0, 3).map(v => v * 255) : m.slice(0, 3) }
    const lum = c => { const [r, g, b] = parse(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return ((x + 0.05) / (y + 0.05)).toFixed(2) }
    const field = document.querySelector('[data-slot="aui_edit-composer-root"] [data-slot="composer-rich-input"]')
    const box = field.closest('.composer-human-message')
    const ground = getComputedStyle(box).backgroundColor
    const rows = [`field ${getComputedStyle(field).color} on ${ground}: ${ratio(getComputedStyle(field).color, ground)}:1`]
    for (const b of box.querySelectorAll('button')) { const c = getComputedStyle(b).color; rows.push(`button "${b.getAttribute('aria-label') || b.innerText.trim()}" ${c}: ${ratio(c, ground)}:1`) }
    return rows.join('\n')
  }))
  const b = await msg.boundingBox()
  await page.screenshot({ path: `.altitude-sandbox/shots/edit-${process.env.SHOT ?? 'box'}.png`, clip: { x: b.x, y: b.y, width: b.width, height: Math.min(b.height, 320) } })
  await page.keyboard.press('Escape')
}
