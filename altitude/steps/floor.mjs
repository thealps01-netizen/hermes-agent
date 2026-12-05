// The floor under the cards: each card's bottom, the status bar's box, the window's bottom, and where
// the bar's centre sits against the floor's centre; the top band's height against the cards' top.
export default async ({ page, log }) => log(await page.evaluate(() => {
  const r = s => document.querySelector(s)?.getBoundingClientRect()
  const cards = { rail: r('[data-slot="global-nav"] > *') || r('[data-slot="global-nav"]'), sheet: r('.portal-sidebar'), stage: r('[data-tree-group][data-window-top]:not([data-zone-pane="sessions"])') }
  const bar = r('[data-slot="portal-status-bar"]'); const band = r('[data-slot="portal-title-band"]')
  const bottom = Math.max(...Object.values(cards).filter(Boolean).map(c => c.bottom)); const top = Math.min(...Object.values(cards).filter(Boolean).map(c => c.top))
  const cs = getComputedStyle(document.documentElement)
  return [
    ...Object.entries(cards).map(([k, c]) => `${k}: ${c ? c.top.toFixed(1) + '..' + c.bottom.toFixed(1) : 'none'}`),
    `band 0..${band?.bottom.toFixed(1)}  cards top ${top.toFixed(1)}  gap ${(top - (band?.bottom ?? 0)).toFixed(1)}`,
    `floor ${bottom.toFixed(1)}..${innerHeight} (${(innerHeight - bottom).toFixed(1)}px)  bar ${bar?.top.toFixed(1)}..${bar?.bottom.toFixed(1)}  bar centre off floor centre ${bar ? ((bar.top + bar.bottom) / 2 - (bottom + innerHeight) / 2).toFixed(1) : '-'}`,
    `vars inset-bottom=${cs.getPropertyValue('--portal-workspace-inset-bottom')} open-inset=${cs.getPropertyValue('--portal-status-bar-open-inset')} floor=${cs.getPropertyValue('--portal-status-bar-floor')} height=${cs.getPropertyValue('--portal-status-bar-height')}`
  ].join('\n')
}))
