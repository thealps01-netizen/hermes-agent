// The composer's DOM, for planning: every row under the composer with its slot and the controls in it
// (label, box), and which composer pills exist (approval, project, model, effort, context).
export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const root = document.querySelector('[data-slot="composer-dock"]') ?? document.querySelector('form')
    if (!root) return 'no composer'
    const lines = []
    for (const el of root.querySelectorAll('[data-slot]')) {
      const b = el.getBoundingClientRect()
      if (!b.width || !/row|controls|pill|footer|context|approval|project|toolbar|actions/.test(el.dataset.slot)) continue
      const s = getComputedStyle(el)
      lines.push(`${el.dataset.slot} ${b.width | 0}x${b.height | 0} @${b.x | 0},${b.y | 0} display=${s.display} vis=${s.visibility} :: ${[...el.querySelectorAll('button')].map(x => x.getAttribute('aria-label') || x.innerText.trim()).filter(Boolean).slice(0, 8).join(' | ')}`)
    }
    const pills = [...document.querySelectorAll('[data-testid]')].map(e => e.dataset.testid).filter(t => /pill|approval|context|project/.test(t))
    return lines.join('\n') + `\ntestids: ${[...new Set(pills)].join(', ')}`
  }))
}
