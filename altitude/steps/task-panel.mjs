// Describe the panel above the composer (previous tasks / queued turns) and what paints it.
export default async ({ page, log, shot }) => {
  log(await page.evaluate(() => {
    const all = [...document.querySelectorAll('body *')].filter(e => /^(Previous tasks|d+ Queued)/.test(e.textContent.trim()) && e.getBoundingClientRect().width > 0)
    const hit = all.find(e => !all.some(o => o !== e && e.contains(o)))
    if (!hit) return 'no task panel'
    const out = []
    for (let e = hit, i = 0; e && i < 9; e = e.parentElement, i++) {
      const b = e.getBoundingClientRect(); const cs = getComputedStyle(e)
      out.push(`<${e.tagName.toLowerCase()} slot=${e.dataset.slot} .${e.className.toString().slice(0, 60)}> ${[b.x, b.y, b.width, b.height].map(Math.round)} bg=${cs.backgroundColor} img=${cs.backgroundImage.slice(0, 50)} r=${cs.borderRadius} border=${cs.borderWidth} ${cs.borderColor} shadow=${cs.boxShadow.slice(0, 40)}`)
    }
    return out.join('\n')
  }))
  const dock = await page.locator('[data-slot="composer-dock"]').boundingBox()
  if (dock) await shot('task-panel', { clip: { x: dock.x - 80, y: dock.y + dock.height - 260, width: dock.width + 160, height: 270 } })
}
