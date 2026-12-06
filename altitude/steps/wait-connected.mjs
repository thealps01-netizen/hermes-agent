// Wait (up to WAIT_S seconds, default 120) until the connecting overlay is gone and the sidebar shows.
// The overlay is the full-window cover gateway-connecting-overlay.tsx draws (fixed, glass-opaque, on the
// connecting layer); it fades to opacity 0 and then unmounts.
export default async ({ page, log }) => {
  const end = Date.now() + Number(process.env.WAIT_S || 120) * 1000
  while (Date.now() < end) {
    // The page can still be navigating right after a restart: a failed read counts as not yet.
    const ok = await page.evaluate(() => {
      const cover = [...document.querySelectorAll('[data-glass-opaque]')].find(e => String(e.className).includes('z-(--z-connecting)'))
      const covering = cover && getComputedStyle(cover).opacity !== '0'
      return !covering && Boolean(document.querySelector('.portal-sidebar'))
    }).catch(() => false)
    if (ok) { await page.waitForTimeout(1500); return log('connected') }
    await page.waitForTimeout(1000)
  }
  log('still connecting')
}
