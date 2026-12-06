// For each step row of the last trace: the boxes of the right-hand side of its line (every element
// after the title, with slot, class head, x range, font and opacity, and its text), to line up the
// timers and durations in one right-hand column.
export default async ({ page, log }) => log(await page.evaluate(() => {
  const g = [...document.querySelectorAll('[data-slot="aui_response-group"]')].pop()
  const gb = g.getBoundingClientRect()
  const out = []
  for (const row of g.querySelectorAll('[data-tool-row], [data-slot="delegate-row"]')) {
    const line = row.querySelector('[data-slot="disclosure-row"], [data-slot="delegate-head"]')
    const title = row.querySelector('[data-slot="tool-title"], [data-slot="delegate-goal"]')
    const items = [...line.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() && !title.contains(e))
      .map(e => { const c = getComputedStyle(e); const b = e.getBoundingClientRect(); return `${e.dataset.slot || e.parentElement.dataset.slot || '?'}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 12)}" x${(b.left - gb.left).toFixed(0)}..${(b.right - gb.left).toFixed(0)} ${c.fontSize}/${c.fontWeight} op${c.opacity}` })
    out.push(`${title.textContent.trim().slice(0, 16).padEnd(16)} ${items.join(' | ') || '-'}`)
  }
  return out.join('\n')
}))
