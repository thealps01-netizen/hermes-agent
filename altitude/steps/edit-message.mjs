// Open the edit box of a user message (its Edit action; INDEX=<n> picks one, 0 = the first, default the
// last) and print the colours the edit box and its text resolve to, so text that vanishes into its ground
// shows as numbers. Leaves the box open for a shot.
export default async ({ page, log }) => {
  const all = page.locator('[data-slot="aui_user-message-root"]:visible, [data-role="user"]:visible')
  log(`user messages: ${await all.count()}`)
  const msg = process.env.INDEX ? all.nth(Number(process.env.INDEX)) : all.last()
  if (!(await msg.count())) return log('no user message')
  await msg.scrollIntoViewIfNeeded()
  await msg.hover()
  await page.waitForTimeout(300)
  const edit = msg.getByRole('button', { name: /^edit/i }).last()
  if (!(await edit.count())) return log('no Edit action on hover')
  await edit.click()
  await page.waitForTimeout(500)
  log(await page.evaluate(() => {
    const box = document.querySelector('[data-slot*="edit"] [contenteditable="true"], [data-slot*="edit"] textarea, [data-slot="aui_edit-composer-root"] textarea, [data-slot="aui_edit-composer-root"] [contenteditable]') || document.activeElement
    const out = [`focus: ${box.tagName}[${box.dataset.slot || ''}] .${String(box.className).slice(0, 80)}`]
    for (let e = box; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || e === box) out.push(`${e.tagName}[${e.dataset.slot || ''}] color=${s.color} bg=${s.backgroundColor} caret=${s.caretColor} fill=${s.webkitTextFillColor} op=${s.opacity}`)
      if (out.length > 8) break
    }
    out.push(`text: "${(box.value ?? box.innerText).slice(0, 60)}"`)
    return out.join('\n')
  }))
}
