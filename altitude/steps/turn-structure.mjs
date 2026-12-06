// The open chat's transcript structure: for each message root (user / assistant), its role and the
// sequence of its parts as rendered (text, reasoning group, tool group with its row count, delegation
// card), so a trace card can be planned against what one turn really contains.
export default async ({ page, log }) => log(await page.evaluate(() => {
  const roots = [...document.querySelectorAll('[data-message-id], [data-message-role]')].filter(e => !e.parentElement.closest('[data-message-id], [data-message-role]'))
  return roots.slice(-12).map(m => {
    const role = m.getAttribute('data-message-role') || m.getAttribute('data-role') || (m.querySelector('[data-slot="user-bubble"], .user-bubble') ? 'user' : '?')
    const parts = []
    const walk = el => {
      for (const c of el.children) {
        if (c.matches('[data-tool-group]')) parts.push(`tools(${c.querySelectorAll('[data-tool-row]').length}${c.querySelector('[data-delegate-card]') ? '+delegate' : ''})`)
        else if (c.matches('[data-delegate-card]')) parts.push(`delegate(${c.querySelectorAll('[data-slot="delegate-row"]').length})`)
        else if (c.matches('[data-slot="aui_reasoning-group"], [data-slot*="reasoning"]')) parts.push('reasoning')
        else if (c.matches('[data-slot="aui_message-text"], .aui-md, [data-slot="markdown"]') || (c.tagName === 'P' && c.textContent.trim())) parts.push('text')
        else walk(c)
      }
    }
    walk(m)
    return `${role} id=${(m.getAttribute('data-message-id') || '').slice(0, 10)} parts: ${parts.join(' → ') || '-'}`
  }).join('\n')
}))
