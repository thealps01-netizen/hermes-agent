// Dump the Chats panel from the agents heading down to the first agent card: each block's box,
// role/slot, fill, radius, text and buttons, to see what the machine header ("This device") is made of.
export default async ({ page, log, shot }) => {
  log(await page.evaluate(() => {
    const first = document.querySelector('[data-slot="agent-heading"]')
    if (!first) return 'no agent cards'
    let host = first.parentElement
    while (host && !host.textContent.includes('This device')) host = host.parentElement
    const out = []
    const alpha = c => { const m = c.match(/\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1 }
    const walk = (el, d) => {
      if (d > 7 || out.length > 70) return
      if (el.matches('[data-slot="agent-heading"]')) { out.push(`${'  '.repeat(d)}[agent-heading …]`); return }
      const b = el.getBoundingClientRect(); if (!b.height) return
      const cs = getComputedStyle(el)
      const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').slice(0, 30)
      const attrs = [...el.attributes].filter(a => /^(data-|aria-label|role)/.test(a.name)).map(a => `${a.name.replace('data-', '')}=${a.value.slice(0, 24)}`).join(' ')
      out.push(`${'  '.repeat(d)}<${el.tagName.toLowerCase()} ${attrs} .${(el.className?.baseVal ?? el.className).toString().split(' ').slice(0, 3).join('.')}> ${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}${alpha(cs.backgroundColor) > 0.02 ? ' bg=' + cs.backgroundColor : ''}${parseFloat(cs.borderTopLeftRadius) ? ' r=' + cs.borderRadius : ''} font=${cs.fontSize}/${cs.fontWeight} ${cs.textTransform}${own ? ` "${own}"` : ''}`)
      if (el.tagName !== 'svg') for (const c of el.children) walk(c, d + 1)
    }
    walk(host, 0)
    return out.join('\n')
  }))
}
