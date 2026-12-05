// Dump the last assistant message's structure (slots, data-* flags, classes, text) a few levels deep,
// so the run trace can be built on Hermes' own markup. DEPTH (default 7).
export default async ({ page, log }) => {
  log(await page.evaluate(([depth, has]) => {
    const msgs = [...document.querySelectorAll('[data-slot="aui_assistant-message-content"]')]
    // HAS: pick the last message that contains this selector (default: any message).
    const root = has ? msgs.reverse().find(m => m.querySelector(has)) : msgs[msgs.length - 1]
    if (!root) return 'no assistant message'
    const lines = []
    const walk = (el, d) => {
      if (d > depth || lines.length > 160) return
      const b = el.getBoundingClientRect()
      if (!b.width && !b.height && el.children.length === 0) return
      const data = [...el.attributes].filter(a => a.name.startsWith('data-') || a.name === 'role' || a.name.startsWith('aria-exp')).map(a => `${a.name.replace('data-', '')}${a.value ? '=' + a.value.slice(0, 24) : ''}`).join(' ')
      const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').slice(0, 50)
      lines.push(`${'  '.repeat(d)}<${el.tagName.toLowerCase()} ${data} .${el.className?.baseVal ?? el.className.toString().split(' ').slice(0, 3).join('.')}> ${Math.round(b.width)}x${Math.round(b.height)}${own ? ' "' + own + '"' : ''}`)
      for (const c of el.children) walk(c, d + 1)
    }
    walk(root, 0)
    return lines.join('\n')
  }, [Number(process.env.DEPTH || 7), process.env.HAS || ""]))
}
