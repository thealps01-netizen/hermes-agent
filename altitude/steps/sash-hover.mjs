// Hover the sash left of the stage and report the grab bar's box against the stage card; shoot it.
export default async ({ page, log, shot }) => {
  const r = await page.evaluate(() => { const s = [...document.querySelectorAll('[role="separator"][data-sash-overlap]')].map(e => e.getBoundingClientRect()).filter(b => b.height > 300).sort((a, b) => b.left - a.left)[0]; return s && { x: s.left + s.width / 2, y: s.top + s.height / 2, top: s.top, bottom: s.bottom } })
  if (!r) return log('no vertical sash')
  await page.mouse.move(r.x, r.y)
  await page.waitForTimeout(400)
  log(await page.evaluate(() => { const bar = [...document.querySelectorAll('[role="separator"][data-sash-overlap] > span:last-child')].map(e => [e, e.getBoundingClientRect()]).filter(([, b]) => b.height > 300 || (b.height > 100 && b.width < 8)).sort((a, b) => b[1].left - a[1].left)[0]; if (!bar) return 'no bar'; const [e, b] = bar; const cs = getComputedStyle(e); return `grab bar y=${b.top.toFixed(0)}..${b.bottom.toFixed(0)} w=${b.width} opacity=${cs.opacity} r=${cs.borderRadius}` }))
  await shot('sash-hover', { clip: { x: r.x - 40, y: r.top - 10, width: 80, height: 70 } })
  await page.mouse.move(5, 500)
}
