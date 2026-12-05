// Reload the sandbox renderer, then dump the sidebar's element outline (tags, data-*, classes).
export default async ({ page, shot, log }) => {
  await page.reload()
  await page.waitForTimeout(6000)
  await shot('01-profiles')
  const outline = await page.evaluate(() => {
    const root = document.querySelector('[data-slot="sidebar"], aside, nav')
    const side = [...document.querySelectorAll('*')].find(e => e.textContent?.trim() === 'researcher')?.closest('[data-tree-group], li, section, div[role]')
    const walk = (el, depth, out) => {
      if (depth > 9 || out.length > 160) return
      const attrs = [...el.attributes].filter(a => a.name.startsWith('data-') || a.name === 'role' || a.name === 'aria-label').map(a => `${a.name}=${a.value.slice(0, 40)}`).join(' ')
      const cls = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean).slice(0, 5).join('.')
      const text = el.children.length === 0 ? (el.textContent || '').trim().slice(0, 30) : ''
      out.push(`${'  '.repeat(depth)}${el.tagName.toLowerCase()}${cls ? '.' + cls : ''} ${attrs} ${text ? '"' + text + '"' : ''}`)
      for (const c of el.children) walk(c, depth + 1, out)
    }
    const out = []
    const group = side?.closest('[data-portal-agent-groups], [data-slot], ul, section') || side
    walk(group?.parentElement || document.body, 0, out)
    return out.join('\n')
  })
  log(outline)
}
