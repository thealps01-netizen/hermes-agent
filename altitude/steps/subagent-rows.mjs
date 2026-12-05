// The sidebar's subagent groups: each group's state, its lines (status, text, box), and where the
// lane's pieces sit against the group's box (any piece past the group's bottom is an overflow).
// SHOT names a crop of the chat list around the first group.
export default async ({ page, log, shot }) => {
  const r = await page.evaluate(() => {
    const groups = [...document.querySelectorAll('[data-slot="session-subagents"]')]
    if (!groups.length) return { text: 'no subagent groups' }
    const out = []
    for (const g of groups) {
      const gb = g.getBoundingClientRect()
      const row = g.parentElement?.querySelector('.portal-session-row')
      const mark = row?.querySelector('[data-slot="session-row-mark"], .portal-row-mark, [class*="mark"]')
      const mb = mark?.getBoundingClientRect()
      out.push(`group open=${g.hasAttribute('data-open')} live=${g.hasAttribute('data-live')} box=${gb.left.toFixed(0)},${gb.top.toFixed(1)} ${gb.width.toFixed(0)}x${gb.height.toFixed(1)} parent-mark-centre-x=${mb ? (mb.left + mb.width / 2).toFixed(1) : '-'} toggle="${g.querySelector('[data-slot="session-subagents-toggle"]')?.textContent}"`)
      const pos = getComputedStyle(g.querySelector('[data-slot="session-subagents-toggle"]')).backgroundPositionX
      out.push(`  lane centre x=${(gb.left + parseFloat(pos) + 0.75).toFixed(2)}`)
      let lowest = 0
      for (const li of g.querySelectorAll('[data-slot="session-subagent"]')) {
        const b = li.getBoundingClientRect(); const node = li.querySelector('[data-slot="session-subagent-node"]').getBoundingClientRect()
        const before = getComputedStyle(li, '::before'); const trunk = getComputedStyle(li).backgroundSize.split(' ')[1]
        const trunkEnd = b.top + (trunk.startsWith('calc') ? b.height * 0.5 - 8 : trunk.endsWith('%') ? b.height * parseFloat(trunk) / 100 : parseFloat(trunk))
        const end = Math.max(b.top + parseFloat(before.top) + parseFloat(before.height), trunkEnd)
        lowest = Math.max(lowest, end)
        out.push(`  ${li.dataset.status.padEnd(6)} "${li.textContent}" y=${b.top.toFixed(1)}+${b.height.toFixed(1)} node=${(node.left + node.width / 2).toFixed(1)},${(node.top + node.height / 2).toFixed(1)} curve-end-x=${(b.left + parseFloat(before.left) + parseFloat(before.width)).toFixed(1)} node-left=${node.left.toFixed(1)}`)
      }
      out.push(`  lane lowest y=${lowest.toFixed(1)} group bottom=${gb.bottom.toFixed(1)} overflow=${(lowest - gb.bottom).toFixed(1)}`)
    }
    const g = groups[0].parentElement.getBoundingClientRect()
    return { text: out.join('\n'), clip: { x: Math.max(0, g.left - 12), y: Math.max(0, g.top - 50), width: g.width + 24, height: g.height + 100 } }
  })
  log(r.text)
  if (r.clip && process.env.SHOT) await shot(process.env.SHOT, { clip: r.clip, scale: 'device' })
}
