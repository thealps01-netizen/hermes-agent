export default async ({ page, shot, log }) => {
  const tab = page.locator('[data-slot="pane-tab"][data-active="true"]')
  await tab.hover()
  await page.waitForTimeout(400)
  const r = await page.evaluate(() => {
    const t = document.querySelector('[data-slot="pane-tab"][data-active="true"]')
    const box = e => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), getComputedStyle(e).opacity] }
    return { mark: box(t.querySelector('[data-slot="tab-live-mark"]')), close: box(t.querySelector('[data-slot="pane-tab-close"]')) }
  })
  log(JSON.stringify(r))
  await shot(process.env.SHOT || 'tab-hover', { clip: { x: 340, y: 0, width: 600, height: 60 } })
}
