// The last turn trace's state: its data attributes, and each marked part with its role, and every
// step row with its status, as the trace component reads them.
export default async ({ page, log }) => log(await page.evaluate(() => {
  const g = [...document.querySelectorAll('[data-slot="aui_response-group"]')].pop()
  if (!g) return 'no group'
  const attrs = [...g.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name).join(' ')
  const parts = [...g.querySelectorAll('[data-trace-part]')].map(p => `${p.dataset.tracePart}:${(p.dataset.slot || p.className.toString().split(' ')[0] || p.tagName).slice(0, 28)}`)
  const rows = [...g.querySelectorAll('[data-tool-row], [data-slot="delegate-row"]')].map(r => `${r.dataset.slot === 'delegate-row' ? 'sub' : 'tool'}:${r.dataset.status ?? (r.querySelector('.glyph-spinner') ? 'spin' : '-')}`)
  const nodes = [...g.querySelectorAll('[data-slot="turn-trace-lanes"] circle')].map(c => `${c.getAttribute('data-lane')}@${c.getAttribute('cy')}:${c.getAttribute('data-state')}`)
  return `group: ${attrs}\nparts: ${parts.join(' | ')}\nrows: ${rows.join(' ')}\nnodes: ${nodes.join(' ')}\nhead: ${g.querySelector('[data-slot="turn-trace-head"]')?.textContent}`
}))
