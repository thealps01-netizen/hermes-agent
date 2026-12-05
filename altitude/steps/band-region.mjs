// The title band region: the band's box, the search field's box and centre against the band's and
// the window's centre, the native window controls' area, and where the cards start below.
export default async ({ page, log }) => log(await page.evaluate(() => {
  const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null }
  const f = b => b ? `${b.left.toFixed(1)},${b.top.toFixed(1)} ${b.width.toFixed(1)}x${b.height.toFixed(1)}` : '-'
  const band = r('[data-slot="portal-title-band"]')
  const search = r('.portal-title-band-search')
  const wco = navigator.windowControlsOverlay?.getTitlebarAreaRect?.()
  const cards = [...document.querySelectorAll('[data-slot="global-nav"], .portal-sidebar, [data-tree-group][data-window-top]')].map(e => e.getBoundingClientRect()).filter(b => b.height > 100)
  const top = Math.min(...cards.map(c => c.top))
  const kids = band ? [...document.querySelector('[data-slot="portal-title-band"]').querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && e.children.length === 0 }).slice(0, 8).map(e => { const b = e.getBoundingClientRect(); return `${(e.textContent || e.tagName).trim().slice(0, 18)}@${b.top.toFixed(1)}+${b.height.toFixed(1)}` }).join(' | ') : ''
  return [
    `window ${innerWidth}x${innerHeight}`,
    `band ${f(band)}  wco-titlebar-area ${wco ? `${wco.x},${wco.y} ${wco.width}x${wco.height}` : '-'}`,
    `search ${f(search)}  v-off=${band && search ? ((search.top + search.height / 2) - (band.top + band.height / 2)).toFixed(1) : '-'}  h-off-vs-window=${search ? ((search.left + search.width / 2) - innerWidth / 2).toFixed(1) : '-'}`,
    `cards top ${top.toFixed(1)}  gap band->cards ${band ? (top - band.bottom).toFixed(1) : '-'}`,
    `band children: ${kids}`
  ].join('\n')
}))
