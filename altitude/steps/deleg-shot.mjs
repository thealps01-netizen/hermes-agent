// Shoot the last delegation card (with the run card it joins, if any) as SHOT, and report each
// subagent row's state, text, node centre and the lane's extent against the card's box.
export default async ({ page, log, shot }) => {
  const r = await page.evaluate(() => {
    const card = [...document.querySelectorAll('[data-delegate-card]')].pop()
    if (!card) return { text: 'no delegation card' }
    card.scrollIntoView({ block: 'center' })
    const prev = card.previousElementSibling?.matches('[data-tool-group]') ? card.previousElementSibling : null
    const cb = card.getBoundingClientRect(); const top = (prev || card).getBoundingClientRect().top
    const rows = [...card.querySelectorAll('[data-slot="delegate-row"]')].map(row => {
      const b = row.getBoundingClientRect(); const a = getComputedStyle(row, '::after'); const be = getComputedStyle(row, '::before')
      const node = { x: b.left + parseFloat(a.left) + parseFloat(a.width) / 2, y: b.top + parseFloat(a.top) + parseFloat(a.height) / 2 }
      const head = row.querySelector('[data-slot="delegate-head"]').getBoundingClientRect()
      return `${row.dataset.status.padEnd(5)} "${row.innerText.replace(/\n/g, ' | ').slice(0, 70)}" node=${(node.x - cb.left).toFixed(1)},${(node.y - b.top).toFixed(1)} head-mid=${(head.top + head.height / 2 - b.top).toFixed(1)} lane=${be.display === 'none' ? 'none' : (parseFloat(be.top)).toFixed(0) + '..' + (b.height - parseFloat(be.bottom)).toFixed(0) + '/' + b.height.toFixed(0)}`
    })
    return { text: [`card ${cb.width.toFixed(0)}x${cb.height.toFixed(0)} joined=${Boolean(prev)}`, ...rows].join('\n'), clip: { x: cb.left - 10, y: top - 10, width: cb.width + 20, height: cb.bottom - top + 20 } }
  })
  log(r.text)
  if (r.clip && process.env.SHOT) { await page.waitForTimeout(300); await shot(process.env.SHOT, { clip: r.clip, scale: 'device' }) }
}
