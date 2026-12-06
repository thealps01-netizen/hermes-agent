// Open the Rename dialog for a chat (right-click its tab, then Rename), type a few letters, and print the
// dialog input's colours with its text selected and while typing; saves rename-selected/-typing.png.
export default async ({ page, log }) => {
  const tab = page.locator('[data-slot="pane-tab"], [role="tab"]').first()
  if (!(await tab.count())) return log('no chat tab')
  await tab.click({ button: 'right' })
  await page.waitForTimeout(400)
  const item = page.getByRole('menuitem', { name: /rename/i }).first()
  if (!(await item.count())) {
    log('menu items: ' + (await page.getByRole('menuitem').allInnerTexts()).join(' / '))
    await page.keyboard.press('Escape')
    return
  }
  await item.click()
  await page.waitForTimeout(500)
  const input = page.locator('[role="dialog"] input').first()
  if (!(await input.count())) return log('no rename input')
  const colours = () => input.evaluate(f => {
    const s = getComputedStyle(f), sel = getComputedStyle(f, '::selection')
    const out = [`input color=${s.color} fill=${s.webkitTextFillColor} bg=${s.backgroundColor} caret=${s.caretColor} | selection color=${sel.color} bg=${sel.backgroundColor}`]
    for (let e = f.parentElement; e && out.length < 5; e = e.parentElement) { const c = getComputedStyle(e); if (c.backgroundColor !== 'rgba(0, 0, 0, 0)') out.push(`${e.tagName}[${e.dataset.slot || ''}] bg=${c.backgroundColor} color=${c.color}`) }
    return out.join('\n')
  })
  const box = await page.locator('[role="dialog"]').first().boundingBox()
  log('selected on open:\n' + (await colours()))
  await page.screenshot({ path: '.altitude-sandbox/shots/rename-selected.png', clip: box })
  await page.keyboard.press('End')
  await page.keyboard.type(' x2')
  await page.waitForTimeout(200)
  log('typing:\n' + (await colours()))
  await page.screenshot({ path: '.altitude-sandbox/shots/rename-typing.png', clip: box })
  await page.keyboard.press('Escape')
}
