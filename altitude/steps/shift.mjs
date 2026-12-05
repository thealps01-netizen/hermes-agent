// Find layout shift on the left side: record the boxes of the sidebar's parts, click a target, then
// sample the boxes at several moments and print every part that moved or resized by more than 0.5px.
// Targets: each agent card's chat button, then a chat row under another agent, then a tab.
export default async ({ page, log }) => {
  const boxes = () => page.evaluate(() => {
    const out = {}
    const add = (key, el) => { if (!el) return; const b = el.getBoundingClientRect(); out[key] = [b.x, b.y, b.width, b.height].map(v => Math.round(v * 10) / 10) }
    add('sidebar', document.querySelector('.portal-sidebar'))
    add('nav', document.querySelector('[data-slot="global-nav"]'))
    add('main', document.querySelector('[data-zone-tabstrip]'))
    document.querySelectorAll('[data-slot="global-nav"] a, [data-slot="global-nav"] button').forEach((e, i) => add(`navitem${i}:${e.textContent.trim().slice(0, 10)}`, e))
    document.querySelectorAll('[data-slot="agent-heading"]').forEach((e, i) => {
      add(`card${i}`, e)
      add(`card${i}.name`, e.querySelector('.portal-agent-name'))
      add(`card${i}.sub`, e.querySelector('.portal-agent-subtitle'))
    })
    document.querySelectorAll('.portal-session-row').forEach((e, i) => { if (i < 12) add(`row${i}:${e.textContent.trim().slice(0, 12)}`, e) })
    return out
  })
  const diff = (a, b) => Object.keys({ ...a, ...b }).filter(k => !a[k] || !b[k] || a[k].some((v, i) => Math.abs(v - b[k][i]) > 0.5)).map(k => `${k}: ${a[k] ?? 'none'} → ${b[k] ?? 'none'}`)
  const probe = async (label, click) => {
    const before = await boxes()
    await click()
    for (const t of [16, 120, 400, 1200, 2800]) {
      await page.waitForTimeout(t === 16 ? 16 : t - [16, 120, 400, 1200, 2800][[16, 120, 400, 1200, 2800].indexOf(t) - 1])
      const d = diff(before, await boxes())
      log(`${label} @${t}ms: ${d.length ? '\n   ' + d.slice(0, 10).join('\n   ') : 'no shift'}`)
    }
  }
  const cards = await page.locator('[data-slot="agent-group"]').count()
  for (let i = 0; i < cards; i++) {
    await probe(`card ${i}`, () => page.locator('[data-slot="agent-group"]').nth(i).locator('.portal-agent-chat').first().click())
  }
  const row = page.locator('.portal-session-open').nth(Number(process.env.ROW || 1))
  if (await row.count()) await probe('chat row', () => row.click())
  const tab = page.locator('[data-zone-tabstrip] [data-slot="pane-tab"]').first()
  if (await tab.count()) await probe('tab', () => tab.click())
}
