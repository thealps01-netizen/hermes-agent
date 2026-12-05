// List the composer dock's direct and second-level children with boxes, radii, borders and shadows, and
// shoot the seam between the task stack and the composer at 3x.
export default async ({ page, log, shot }) => {
  const r = await page.evaluate(() => {
    const dock = document.querySelector('[data-slot="composer-dock"]')
    if (!dock) return { text: 'no dock' }
    const out = []
    const walk = (el, d) => {
      for (const c of el.children) {
        const b = c.getBoundingClientRect(); const cs = getComputedStyle(c)
        if (!b.height) continue
        out.push(`${'  '.repeat(d)}<${c.tagName.toLowerCase()} ${c.dataset.slot ? 'slot=' + c.dataset.slot : ''} .${c.className?.toString().split(' ').slice(0, 3).join('.')}> x=${Math.round(b.left)}..${Math.round(b.right)} y=${Math.round(b.top)}..${Math.round(b.bottom)} r=${cs.borderRadius} bd=${cs.borderWidth} ${cs.borderColor} bg=${cs.backgroundColor} sh=${cs.boxShadow.slice(0, 70)} mt=${cs.marginTop} z=${cs.zIndex}`)
        if (d < 3) walk(c, d + 1)
      }
    }
    walk(dock, 0)
    const stack = document.querySelector('[data-slot="composer-status-stack"]')?.getBoundingClientRect()
    return { text: out.slice(0, 40).join('\n'), seam: stack ? { x: stack.left - 20, y: stack.bottom - 40, width: stack.width + 40, height: 80 } : null }
  })
  log(r.text)
  if (r.seam) await shot('stack-seam', { clip: r.seam, scale: 'device' })
}
