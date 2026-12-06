// The chat tab group's zone and the pane layout, before and after selecting another tab (PICK index):
// data-zone-pane of each tree group, its width, and its tabs; shows why the tab sizing rule switches.
export default async ({ page, log }) => {
  const read = () => page.evaluate(() => [...document.querySelectorAll('[data-tree-group]')].map(g => {
    const b = g.getBoundingClientRect()
    const tabs = [...g.querySelectorAll(':scope > [data-panel-header] [role="tab"]')].map(t => `${t.getAttribute('aria-selected') === 'true' ? '*' : ''}${t.textContent.trim().slice(0, 14)}`)
    return `group zone=${g.dataset.zonePane ?? '-'} x=${b.left.toFixed(0)} w=${b.width.toFixed(0)} visible=${b.width > 0} tabs=[${tabs.join(' | ')}]`
  }).join('\n'))
  log('before\n' + await read())
  const tabs = page.locator('[data-zone-tabstrip] [role="tab"]')
  await tabs.nth(Number(process.env.PICK || 0) % await tabs.count()).click()
  await page.waitForTimeout(800)
  log('after\n' + await read())
}
