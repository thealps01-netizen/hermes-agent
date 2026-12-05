// Measure the task stack against the composer it sits on: boxes, radii, borders, the last task row,
// and whether anything inside the stack is drawn under the composer.
export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const q = s => document.querySelector(s)
    const box = el => { if (!el) return 'none'; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return `x=${Math.round(b.left)}..${Math.round(b.right)} y=${Math.round(b.top)}..${Math.round(b.bottom)} radius=${cs.borderRadius} border=${cs.borderWidth} ${cs.borderStyle} shadow=${cs.boxShadow.slice(0, 60)} bg=${cs.backgroundColor} overflow=${cs.overflow} z=${cs.zIndex} pos=${cs.position}` }
    const stack = q('[data-slot="composer-task-stack"], [data-task-stack], .composer-task-stack, [data-slot*="task"]')
    const composer = q('[data-slot="composer-root"], [data-slot="aui_composer-root"], .composer-root, form[data-slot*="composer"]')
    const out = [`stack ${stack?.dataset.slot || stack?.className?.toString().slice(0, 50)}: ${box(stack)}`, `composer ${composer?.dataset.slot || composer?.className?.toString().slice(0, 50)}: ${box(composer)}`]
    if (stack) {
      let p = stack.parentElement
      for (let i = 0; i < 3 && p; i++, p = p.parentElement) out.push(`  parent${i} ${p.dataset.slot || p.className?.toString().slice(0, 60)}: ${box(p)}`)
      const rows = [...stack.querySelectorAll('li, [role="listitem"], [data-task-row], [data-slot*="task-row"]')]
      const last = rows[rows.length - 1]
      if (last) out.push(`last row "${last.textContent.trim().slice(0, 30)}": ${box(last)}`)
      const cb = composer?.getBoundingClientRect()
      if (cb) for (const r of rows) { const b = r.getBoundingClientRect(); if (b.bottom > cb.top + 0.5) out.push(`UNDER composer by ${Math.round(b.bottom - cb.top)}px: "${r.textContent.trim().slice(0, 30)}"`) }
    }
    return out.join('\n')
  }))
}
