// Open every step row of the last trace (thinking, tool rows, background result) and print, per row,
// the elements under the row's header: slot, tag, class head, box, and leaf text; to restyle the bodies.
export default async ({ page, log }) => {
  const head = page.locator('[data-slot="aui_response-group"] [data-slot="turn-trace-head"]').last()
  if ((await head.count()) && (await head.getAttribute('aria-expanded')) === 'false') await head.click()
  const group = page.locator('[data-slot="aui_response-group"]').last()
  const toggles = group.locator('[data-tool-row] [data-slot="disclosure-row-toggle"], [data-slot="aui_thinking-disclosure"] [data-slot="disclosure-row-toggle"], [data-slot="aui_background-result"] [data-slot="disclosure-row-toggle"]')
  const n = await toggles.count()
  for (let i = 0; i < n; i++) {
    const t = toggles.nth(i)
    if ((await t.getAttribute('aria-expanded')) !== 'true') await t.click().catch(() => {})
    await page.waitForTimeout(150)
  }
  await page.mouse.move(2, 2)
  await page.waitForTimeout(400)
  log(await page.evaluate(() => {
    const g = [...document.querySelectorAll('[data-slot="aui_response-group"]')].pop()
    const gb = g.getBoundingClientRect()
    const out = []
    const rows = g.querySelectorAll('[data-tool-row], [data-slot="aui_thinking-disclosure"], [data-slot="aui_background-result"]')
    for (const row of rows) {
      out.push(`== ${row.dataset.slot || 'tool-row'}`)
      const walk = (e, d) => {
        for (const c of e.children) {
          if (['svg', 'path'].includes(c.tagName.toLowerCase())) continue
          const b = c.getBoundingClientRect()
          const txt = c.children.length === 0 ? ` "${c.textContent.trim().slice(0, 40)}"` : ''
          const aria = c.getAttribute('aria-label') ? ` aria="${c.getAttribute('aria-label')}"` : ''
          out.push(`${'  '.repeat(d)}${c.tagName.toLowerCase()}[${c.dataset.slot || ''}].${String(c.className).split(' ').slice(0, 3).join('.')} x${(b.left - gb.left) | 0} y${(b.top - gb.top) | 0} w${b.width | 0} h${b.height | 0}${aria}${txt}`)
          if (d < 7) walk(c, d + 1)
        }
      }
      walk(row, 1)
    }
    return out.slice(0, 260).join('\n')
  }))
}
