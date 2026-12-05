// Log every DOM mutation during one rail fold, per animation frame: attribute name and element, or
// nodes added/removed, so the frames that restyle the whole page can be matched to what changed.
export default async ({ page, log }) => {
  await page.evaluate(() => {
    window.__muts = []
    let frame = 0
    const start = performance.now()
    const tick = () => { frame++; if (performance.now() - start < 700) requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
    const label = n => n.nodeType === 1 ? `${n.tagName.toLowerCase()}${n.dataset?.slot ? '[' + n.dataset.slot + ']' : ''}.${(n.className?.baseVal ?? n.className ?? '').toString().split(' ')[0]}` : n.nodeName
    window.__mo?.disconnect()
    window.__mo = new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'attributes') {
          if (m.attributeName === 'style' && m.target.tagName === 'NAV') continue
          window.__muts.push(`${frame} attr ${m.attributeName} ${label(m.target)}`)
        } else if (m.type === 'childList') {
          window.__muts.push(`${frame} list +${m.addedNodes.length}-${m.removedNodes.length} ${label(m.target)}`)
        } else window.__muts.push(`${frame} text ${label(m.target.parentElement ?? m.target)}`)
      }
    })
    window.__mo.observe(document.documentElement, { attributes: true, childList: true, subtree: true, characterData: true })
  })
  await page.locator('[data-slot="global-nav-badge"]').click()
  await page.waitForTimeout(800)
  const muts = await page.evaluate(() => { window.__mo.disconnect(); return window.__muts })
  const grouped = muts.reduce((m, s) => { const k = s.replace(/^\d+ /, ''); m[k] = (m[k] || []).concat(+s.split(' ')[0]); return m }, {})
  log(Object.entries(grouped).sort((a, b) => b[1].length - a[1].length).slice(0, 30).map(([k, fr]) => `${fr.length}x ${k}  frames ${fr.slice(0, 12).join(',')}`).join('\n'))
}
