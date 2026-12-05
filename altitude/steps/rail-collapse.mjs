// Set the rail's collapsed preference (COLLAPSED=true|false) the way Hermes stores it, then reload.
export default async ({ page, log }) => {
  const value = process.env.COLLAPSED ?? 'true'
  await page.evaluate(v => localStorage.setItem('hermes.desktop.globalNavCollapsed.v1', v), value)
  await page.reload()
  await page.waitForTimeout(4000)
  log('rail', await page.evaluate(() => { const n = document.querySelector('[data-slot="global-nav"]'); const b = n?.getBoundingClientRect(); return `collapsed=${n?.dataset.collapsed} ${Math.round(b?.x)},${Math.round(b?.y)} ${Math.round(b?.width)}x${Math.round(b?.height)}` }))
}
