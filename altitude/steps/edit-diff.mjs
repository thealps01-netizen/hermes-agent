// In the open chat, list the visible message texts (role, first words, opacity, colour) before and while
// the first user message is being edited, so text that goes away when editing starts shows as a diff.
export default async ({ page, log }) => {
  const read = () => page.evaluate(() => [...document.querySelectorAll('[data-slot="aui_user-message-root"], [data-slot="aui_assistant-message-root"]')]
    .filter(e => e.getClientRects().length && e.offsetParent)
    .map(e => {
      const s = getComputedStyle(e)
      let op = 1
      for (let x = e; x; x = x.parentElement) op *= Number(getComputedStyle(x).opacity)
      const vis = e.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      return `${e.dataset.role || e.dataset.slot.replace('aui_', '')} vis=${vis} op=${op.toFixed(2)} color=${s.color} h=${e.getBoundingClientRect().height | 0} "${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 50)}"`
    }).join('\n'))
  log('before:\n' + (await read()))
  const msg = page.locator('[data-slot="aui_user-message-root"]:visible').first()
  await msg.hover(); await page.waitForTimeout(300)
  await msg.getByRole('button', { name: /^edit/i }).last().click()
  await page.waitForTimeout(600)
  log('editing:\n' + (await read()))
  await page.screenshot({ path: '.altitude-sandbox/shots/edit-diff.png' })
  await page.keyboard.press('Escape')
}
