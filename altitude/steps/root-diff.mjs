// Which inline properties on <html> change while the rail folds: diff the root's inline style each frame.
export default async ({ page, log }) => {
  await page.evaluate(() => {
    const root = document.documentElement
    const snap = () => Object.fromEntries([...root.style].map(n => [n, root.style.getPropertyValue(n)]))
    window.__rootDiffs = {}
    let prev = snap()
    const start = performance.now()
    const tick = () => {
      const now = snap()
      for (const k of new Set([...Object.keys(prev), ...Object.keys(now)])) if (prev[k] !== now[k]) window.__rootDiffs[k] = (window.__rootDiffs[k] || 0) + 1
      prev = now
      if (performance.now() - start < 700) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    window.__followed = [document.documentElement.matches('[data-portal-sheet], [data-viewport-short]'), !!document.querySelector('[data-overlay-surface][data-page-surface]'), !!document.querySelector('[data-narrow-overlay-side]')]
  })
  await page.locator('[data-slot="global-nav-badge"]').click()
  await page.waitForTimeout(800)
  log(await page.evaluate(() => `root inline changes: ${JSON.stringify(window.__rootDiffs)}  followers(sheet/short, page, narrow)=${window.__followed}`))
}
