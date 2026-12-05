// Name what paints the working marks and the composer dock's floor, so the theme can target them.
export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const out = []
    const desc = e => { const cs = getComputedStyle(e); const b = e.getBoundingClientRect(); return `<${e.tagName.toLowerCase()} slot=${e.dataset.slot} .${e.className?.baseVal ?? e.className.toString().slice(0, 80)}> ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} color=${cs.color} fill=${cs.fill} stroke=${cs.stroke} bg=${cs.backgroundColor} anim=${cs.animationName}` }
    // Small icons next to "Running …" and in the task list.
    for (const label of document.querySelectorAll('[data-slot="status-row"], .tool-summary-btn')) {
      const icon = label.querySelector('svg, [data-slot*="glyph"], [class*="glyph"], [class*="spinner"], [class*="activity"]')
      if (icon) out.push(`${label.textContent.trim().slice(0, 30)} → ${desc(icon)} | parent ${desc(icon.parentElement)}`)
    }
    // Floor behind the composer.
    const dock = document.querySelector('[data-slot="composer-dock"]')
    if (dock) { const before = getComputedStyle(dock, '::before'); out.push(`dock::before content=${before.content} bg=${before.backgroundImage.slice(0, 120)} color=${before.backgroundColor} inset=${before.inset} mask=${before.maskImage.slice(0, 80)}`) }
    return out.join('\n')
  }))
}
