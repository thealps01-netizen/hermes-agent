// Hover each step row of the last trace and check, per row, that the chevron follows the title and that
// neither it nor the dismiss (x) overlaps the duration. Prints the boxes, FAIL on an overlap, and a count.
export default async ({ page, log }) => {
  const rows = page.locator('[data-slot="aui_response-group"]').last().locator('[data-tool-row] > div > [data-slot="disclosure-row"]')
  let fails = 0
  for (let i = 0; i < (await rows.count()); i++) {
    const row = rows.nth(i)
    await row.hover()
    await page.waitForTimeout(250)
    const m = await row.evaluate(r => {
      const b = e => (e ? e.getBoundingClientRect() : null)
      const title = b(r.querySelector('[data-slot="tool-title"] > span'))
      const chevron = b(r.querySelector('.codicon-chevron-right'))
      const time = b(r.querySelector('[data-slot="tool-duration"]'))
      const x = b(r.querySelector('[data-slot="tool-dismiss"]'))
      const cy = e => (e ? Math.round(e.top + e.height / 2) : null)
      return {
        name: r.innerText.trim().split('\n')[0].slice(0, 22),
        title: title && title.right,
        chevron: chevron && [chevron.left, chevron.right],
        time: time && [time.left, time.right, cy(time)],
        x: x && [x.left, x.right, cy(x)]
      }
    })
    const bad = []
    if (m.chevron && m.title && m.chevron[0] - m.title > 12) bad.push('chevron not after the title')
    if (m.chevron && m.time && m.chevron[1] > m.time[0]) bad.push('chevron reaches the time')
    if (m.x && m.time && m.x[0] < m.time[1] + 2) bad.push('x touches the time')
    if (m.x && m.time && Math.abs(m.x[2] - m.time[2]) > 1) bad.push('x not level with the time')
    if (bad.length) fails++
    const r = v => (Array.isArray(v) ? v.map(n => n | 0).join('-') : v == null ? '-' : v | 0)
    log(`${bad.length ? 'FAIL' : 'ok  '} ${m.name.padEnd(22)} title→${r(m.title)} chevron ${r(m.chevron)} time ${r(m.time)} x ${r(m.x)} ${bad.join(', ')}`)
  }
  log(`${fails} rows failed`)
}
