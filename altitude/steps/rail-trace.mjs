// Trace one rail fold with the DevTools timeline and summarise what each frame spends: layout (time,
// nodes laid out, root), style recalcs, and paint (time and the painted layers' sizes).
import fs from 'node:fs'
export default async ({ page, log }) => {
  const cdp = await page.context().newCDPSession(page)
  const events = []
  cdp.on('Tracing.dataCollected', d => events.push(...d.value))
  const done = new Promise(r => cdp.once('Tracing.tracingComplete', r))
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.invalidationTracking', transferMode: 'ReportEvents' })
  // HOLD_ROOT=1: hold back the per-frame :root write of --portal-rail-width (see rail-no-root.mjs).
  if (process.env.HOLD_ROOT) await page.evaluate(() => {
    const root = document.documentElement.style
    const orig = window.__origSet ?? (window.__origSet = CSSStyleDeclaration.prototype.setProperty)
    CSSStyleDeclaration.prototype.setProperty = function (name, value, prio) {
      if (this === root && name === '--portal-rail-width') { window.__held = value; return }
      return orig.call(this, name, value, prio)
    }
  })
  await page.locator('[data-slot="global-nav-badge"]').click()
  await page.waitForTimeout(800)
  if (process.env.HOLD_ROOT) await page.evaluate(() => {
    CSSStyleDeclaration.prototype.setProperty = window.__origSet
    if (window.__held) document.documentElement.style.setProperty('--portal-rail-width', window.__held)
  })
  await cdp.send('Tracing.end')
  await done
  const pick = name => events.filter(e => e.name === name && e.ph === 'X' && e.dur)
  const ms = list => (list.reduce((a, e) => a + e.dur, 0) / 1000).toFixed(0)
  const layouts = pick('Layout')
  const styles = pick('UpdateLayoutTree')
  const paints = pick('Paint')
  const prepaint = pick('PrePaint')
  const commits = pick('Commit')
  const layers = pick('UpdateLayer').concat(pick('Layerize'))
  const big = paints.map(p => p.args?.data?.clip).filter(Boolean).map(c => `${Math.round(Math.abs(c[2] - c[0]))}x${Math.round(Math.abs(c[5] - c[1]))}`)
  const counts = big.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {})
  log(`layout: ${layouts.length}x ${ms(layouts)}ms, avg nodes ${(layouts.reduce((a, e) => a + (e.args?.beginData?.dirtyObjects || 0), 0) / Math.max(1, layouts.length)).toFixed(0)} dirty / ${(layouts.reduce((a, e) => a + (e.args?.beginData?.totalObjects || 0), 0) / Math.max(1, layouts.length)).toFixed(0)} total`)
  log(`style: ${styles.length}x ${ms(styles)}ms (avg elements ${(styles.reduce((a, e) => a + (e.args?.elementCount || 0), 0) / Math.max(1, styles.length)).toFixed(0)})`)
  log(`prepaint: ${prepaint.length}x ${ms(prepaint)}ms, paint: ${paints.length}x ${ms(paints)}ms, layerize: ${ms(layers)}ms, commit: ${ms(commits)}ms`)
  log(`painted rects (count): ${Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k}×${v}`).join('  ')}`)
  const each = styles.map(e => `${(e.dur / 1000).toFixed(1)}ms/${e.args?.elementCount ?? '?'}`)
  log(`style recalcs (time/elements): ${each.join(' ')}`)
  // What invalidated style: the nodes and reasons the timeline recorded just before each recalc.
  const inval = events.filter(e => /StyleInvalidatorInvalidationTracking|StyleRecalcInvalidationTracking/.test(e.name))
  const reasons = inval.reduce((m, e) => { const d = e.args?.data || {}; const k = `${d.reason || d.invalidationList?.[0]?.classes || e.name}|${d.nodeName || ''}`; m[k] = (m[k] || 0) + 1; return m }, {})
  log(`invalidations: ${Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k}×${v}`).join('  ')}`)
  fs.writeFileSync(process.env.OUT || 'rail-trace.json', JSON.stringify(events.slice(0, 1)))
}
