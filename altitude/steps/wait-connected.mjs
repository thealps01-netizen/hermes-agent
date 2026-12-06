// Wait (up to WAIT_S seconds, default 120) until the opening overlay is gone and the sidebar shows.
export default async ({ page, log }) => {
  const end = Date.now() + Number(process.env.WAIT_S || 120) * 1000
  while (Date.now() < end) {
    const ok = await page.evaluate(() => !document.querySelector('[data-slot="connecting-mark"]') && Boolean(document.querySelector('.portal-sidebar')))
    if (ok) { await page.waitForTimeout(1500); return log('connected') }
    await page.waitForTimeout(1000)
  }
  log('still connecting')
}
