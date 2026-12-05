// Check the task stack and composer read as one card in each state: at rest, with the composer
// focused, and with the stack folded by its grip. Reports edge colours, x-extents and corner radii,
// and shoots the seam in each state (stack-seam-<state>.png).
export default async ({ page, log, shot }) => {
  const measure = async state => {
    const r = await page.evaluate(() => {
      const st = document.querySelector('[data-slot="composer-status-stack"] > div')
      const cs = document.querySelector('[data-slot="composer-surface"]')
      const a = st?.getBoundingClientRect(); const b = cs.getBoundingClientRect()
      const sa = st && getComputedStyle(st); const sb = getComputedStyle(cs)
      const visible = a && a.height > 2 && getComputedStyle(st.closest('.status-drawer-content')).visibility === 'visible'
      return {
        text: `stack ${visible ? `x=${Math.round(a.left)}..${Math.round(a.right)} edge=${sa.borderLeftColor}` : 'folded'} | composer x=${Math.round(b.left)}..${Math.round(b.right)} edge=${sb.borderLeftColor} corners=${sb.borderRadius}${visible ? ` match=${sa.borderLeftColor === sb.borderLeftColor && Math.round(a.left) === Math.round(b.left) && Math.round(a.right) === Math.round(b.right)}` : ''}`,
        clip: { x: b.left - 20, y: b.top - 40, width: b.width + 40, height: 80 }
      }
    })
    log(`${state.padEnd(8)} ${r.text}`)
    await shot(`stack-seam-${state}`, { clip: r.clip })
  }
  await page.mouse.click(5, 300)
  await page.waitForTimeout(300)
  await measure('rest')
  await page.locator('[data-slot="composer-rich-input"], [contenteditable="true"]').first().click()
  await page.waitForTimeout(300)
  await measure('focused')
  await page.locator('[data-slot="status-drawer-toggle"]').click()
  await page.waitForTimeout(700)
  await measure('folded')
  await page.locator('[data-slot="status-drawer-toggle"]').click()
  await page.waitForTimeout(700)
}
