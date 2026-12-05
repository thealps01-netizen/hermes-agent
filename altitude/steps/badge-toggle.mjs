// Click the rail's wing badge and report the rail's state and width before, mid-snap and after.
export default async ({ page, log }) => {
  const state = () => page.evaluate(() => {
    const n = document.querySelector('[data-slot="global-nav"]')
    const b = document.querySelector('[data-slot="global-nav-badge"]')
    return `collapsed=${n.dataset.collapsed} width=${Math.round(n.getBoundingClientRect().width)} badge=${b?.tagName.toLowerCase()} aria-expanded=${b?.getAttribute('aria-expanded')} label="${b?.getAttribute('aria-label')}"`
  })
  log('before ', await state())
  await page.locator('[data-slot="global-nav-badge"]').click()
  await page.waitForTimeout(90)
  log('mid    ', await state())
  await page.waitForTimeout(900)
  log('after  ', await state())
}
