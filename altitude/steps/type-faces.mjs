// The faces actually drawn: for a set of landmarks (page title, agent name, brand, body text, chips,
// composer, sidebar rows), the computed font-family's first face, weight and tracking, and whether the
// browser has that face loaded. Use it to compare a theme's type against Hermes' own.
export default async ({ page, log }) => {
  const rows = await page.evaluate(async () => {
    await document.fonts.ready
    const picks = {
      brand: '.portal-nav-brand',
      'agent name': '[data-slot="agent-heading"] .portal-agent-name',
      'page title': 'h1',
      'chat row': '[data-slot="session-row"], .portal-session-row',
      composer: '[data-slot="portal-composer-body"] [contenteditable], [data-slot="portal-composer-body"] textarea',
      message: '.aui-md p',
      'tab title': '[data-zone-tabstrip] [role="tab"]',
      button: '[data-slot="portal-title-band"] button'
    }
    return Object.entries(picks).map(([name, sel]) => {
      const el = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length)
      if (!el) return `${name}: not on screen`
      const s = getComputedStyle(el)
      const first = s.fontFamily.split(',')[0].trim().replace(/["']/g, '')
      const loaded = document.fonts.check(`${s.fontWeight} 12px "${first}"`)
      return `${name.padEnd(11)} ${first} ${s.fontWeight} ${s.fontSize} tracking=${s.letterSpacing} loaded=${loaded}`
    })
  })
  log(rows.join('\n'))
}
