export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const r = document.documentElement, s = getComputedStyle(r)
    const attrs = [...r.attributes].map(a => `${a.name}=${a.value.slice(0, 30)}`).join(' ')
    const vars = ['--theme-background-seed', '--ui-base', '--ui-bg-sidebar', '--portal-surface-canvas', '--portal-text-brand', '--portal-surface-brand', '--ui-bg-card', '--portal-raw-accent']
    return attrs + '\n' + vars.map(v => `${v}: ${s.getPropertyValue(v).trim().slice(0, 60)}`).join('\n') + '\nstyle#: ' + [...document.querySelectorAll('style[id]')].map(e => e.id).join(',')
  }))
}
