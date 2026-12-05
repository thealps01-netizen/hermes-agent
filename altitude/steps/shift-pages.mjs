// Layout shift on the left side when moving between pages and chats: record boxes of the rail, the
// sidebar and the stage, click a target, and print what moved (>0.5px) at 16ms, 300ms and 1500ms.
export default async ({ page, log }) => {
  const boxes = () => page.evaluate(() => {
    const out = {}
    const add = (key, el) => { if (!el) return; const b = el.getBoundingClientRect(); if (b.width) out[key] = [b.x, b.y, b.width, b.height].map(v => Math.round(v)) }
    add('rail', document.querySelector('[data-slot="global-nav"]'))
    add('sidebar', document.querySelector('.portal-sidebar'))
    add('brand', document.querySelector('[data-slot="global-nav"] img, [data-slot="global-nav"] svg'))
    add('stage', document.querySelector('[data-page-surface]') ?? document.querySelector('[data-zone-tabstrip]')?.parentElement)
    document.querySelectorAll('[data-slot="global-nav"] a, [data-slot="global-nav"] button').forEach((e, i) => add(`nav:${e.textContent.trim().slice(0, 14) || i}`, e))
    document.querySelectorAll('[data-slot="agent-heading"]').forEach((e, i) => add(`card${i}`, e))
    document.querySelectorAll('.portal-session-row').forEach((e, i) => { if (i < 6) add(`row${i}`, e) })
    return out
  })
  const diff = (a, b) => Object.keys({ ...a, ...b }).filter(k => !a[k] || !b[k] || a[k].some((v, i) => Math.abs(v - b[k][i]) > 0.5)).map(k => `${k}: ${a[k] ?? 'none'} → ${b[k] ?? 'none'}`)
  const nav = page.locator('[data-slot="global-nav"]')
  const steps = [
    ['row under Hermes', () => page.locator('[data-slot="agent-group"][aria-label^="Hermes"] .portal-session-open').first().click()],
    ['row under researcher', () => page.locator('[data-slot="agent-group"][aria-label^="researcher"] .portal-session-open').first().click()],
    ['tab 0', () => page.locator('[data-zone-tabstrip] [data-slot="pane-tab"]').first().click()],
    ...['Agents', 'Connections', 'Library', 'Routines', 'Chats'].map(n => [`nav ${n}`, () => nav.locator(':is(a, button)').filter({ hasText: new RegExp(`^\s*${n}\s*$`) }).first().click()])
  ]
  for (const [label, click] of steps) {
    const before = await boxes()
    try { await click() } catch (e) { log(`${label}: could not click (${String(e).slice(0, 60)})`); continue }
    const seen = []
    for (const wait of [16, 284, 1200]) {
      await page.waitForTimeout(wait)
      seen.push(diff(before, await boxes()))
    }
    const moved = [...new Set(seen.flat().map(s => s.split(':')[0] + (s.split(':')[1]?.startsWith(' ') ? '' : ':' + s.split(':')[1])))]
    log(`${label}: ${moved.length ? 'MOVED ' : 'still'}${moved.length ? '\n   16ms ' + seen[0].slice(0, 6).join(' | ') + '\n   300ms ' + seen[1].slice(0, 6).join(' | ') + '\n   1500ms ' + seen[2].slice(0, 6).join(' | ') : ''}`)
  }
}
