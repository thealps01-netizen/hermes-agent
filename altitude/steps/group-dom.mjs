// For the last response group: the element tree from the group down (DEPTH levels, default 7; at most
// MAX lines, default 80), with tag, data-* attributes, first classes, y and height, and the text of
// leaf elements. Used to find a turn's parts and their wrappers for the turn trace.
export default async ({ page, log }) => log(await page.evaluate(([maxDepth, maxLines]) => {
  const group = [...document.querySelectorAll('[data-slot="aui_response-group"]')].pop()
  if (!group) return 'no response group'
  const tag = e => {
    const d = [...e.attributes].filter(a => a.name.startsWith('data-') && a.name !== 'data-state').map(a => `${a.name.slice(5)}${a.value ? '=' + a.value.slice(0, 24) : ''}`).join(',')
    const cls = typeof e.className === 'string' && e.className ? '.' + e.className.split(' ').slice(0, 2).join('.') : ''
    return `${e.tagName.toLowerCase()}${d ? '[' + d + ']' : ''}${cls}`
  }
  const lines = []
  const walk = (e, depth) => {
    if (depth > maxDepth) return
    for (const c of e.children) {
      if (c.tagName === 'svg' || c.tagName === 'path') continue
      const b = c.getBoundingClientRect()
      const text = c.children.length === 0 ? ` "${c.textContent.trim().slice(0, 30)}"` : ''
      lines.push(`${'  '.repeat(depth)}${tag(c)} y=${b.top.toFixed(0)} h=${b.height.toFixed(0)}${text}`)
      walk(c, depth + 1)
    }
  }
  walk(group, 0)
  return lines.slice(0, maxLines).join('\n')
}, [Number(process.env.DEPTH || 7), Number(process.env.MAX || 80)]))
