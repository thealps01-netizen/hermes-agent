// Open the machine panel from the sidebar's "This device" row (the gateway heading) and shoot it
// (machine-<SHOT>.png); log the panel's box, its scroll and clipping, and the labelled controls in it
// (where Reconnect gateway sits). Leaves the panel closed.
export default async ({ page, log }) => {
  const name = process.env.SHOT ?? 'now'
  const sidebar = page.locator('.portal-sidebar')
  if (!(await sidebar.evaluate(e => e.getBoundingClientRect().width > 0).catch(() => false))) {
    await page.locator('[data-slot="global-nav"]').getByRole('button', { name: 'Chats', exact: true }).first().click()
    await page.waitForTimeout(1200)
  }
  await page.keyboard.press('Escape')
  const trigger = page.locator('[data-slot="gateway-heading"] button[aria-haspopup]').first()
  await trigger.click()
  await page.waitForTimeout(1200)
  const info = await page.evaluate(() => {
    const pop = [...document.querySelectorAll('[data-radix-popper-content-wrapper] > *, [role="dialog"]')].filter(e => e.getClientRects().length).pop()
    if (!pop) return null
    const b = pop.getBoundingClientRect()
    const s = getComputedStyle(pop)
    const clipped = [...pop.querySelectorAll('*')].filter(e => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && (r.right > b.right + 0.5 || r.left < b.left - 0.5 || r.bottom > b.bottom + 0.5)
    }).map(e => `${e.tagName}.${String(e.className).slice(0, 30)} "${e.textContent.trim().slice(0, 20)}"`)
    const labelled = [...pop.querySelectorAll('button, a')].map(e => (e.getAttribute('aria-label') || e.textContent.trim()).slice(0, 30)).filter(Boolean)
    return { box: { x: b.x, y: b.y, w: b.width, h: b.height }, text: `panel ${b.width | 0}x${b.height | 0} at ${b.x | 0},${b.y | 0} (window ${innerHeight}) overflowY=${s.overflowY} scrollH=${pop.scrollHeight} maxH=${s.maxHeight}\ncontrols: ${labelled.join(' | ')}\nsticking out: ${clipped.slice(0, 6).join(' ; ') || 'none'}` }
  })
  if (!info) return log('no panel opened')
  log(info.text)
  const hb = await trigger.boundingBox()
  const x = Math.min(hb.x, info.box.x) - 10
  const y = Math.min(hb.y, info.box.y) - 10
  await page.screenshot({ path: `.altitude-sandbox/shots/machine-${name}.png`, clip: { x, y, width: Math.max(hb.x + hb.width, info.box.x + info.box.w) - x + 10, height: Math.max(hb.y + hb.height, info.box.y + info.box.h) - y + 10 } })
  await page.keyboard.press('Escape')
}
