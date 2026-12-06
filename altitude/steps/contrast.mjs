// Contrast probe: for each text role, the glyph box (Range bounds) and its computed colour; the
// ground is sampled from a screenshot strip just above the glyphs by altitude/contrast.py.
import fs from 'node:fs'
export default async ({ page, shot, log }) => {
  const roles = {
    'agent name': '.portal-agent-name',
    'agent subtitle': '.portal-agent-subtitle',
    'open agent name': '[data-active-agent] .portal-agent-name',
    'open agent subtitle': '[data-active-agent] .portal-agent-subtitle',
    'chat title': '[data-slot="session-title"]',
    'chat meta': '[data-slot="session-meta"]',
    'live label': '.portal-type-seg[data-tone="brand"], .portal-type-seg[data-tone="attention"]',
    'section label': '[data-slot="sidebar-section-label"]',
    'tab': '[data-slot="pane-tab"][data-active="true"]',
    'bubble': '[data-slot="aui_user-message-text"]',
    'answer': '[data-slot="aui_assistant-message-content"] p',
    'placeholder': '[data-slot="portal-composer-placeholder"]',
    'nav item': '[data-slot="global-nav"] a, [data-slot="global-nav"] button',
    // The title band: the chat's agent and project, and the command search's label.
    'band text': '.portal-title-band-agent, .portal-title-band-place, .portal-title-band-search-label',
    // The turn trace: its header, each step's title and time, a subagent's goal, the quiet lines.
    'trace text': '[data-slot="turn-trace-title"], [data-slot="turn-trace-meta"], [data-turn-trace] [data-slot="tool-title"], [data-turn-trace] [data-slot="activity-timer"], [data-turn-trace] [data-slot="tool-duration"], [data-turn-trace] [data-slot="delegate-goal"], [data-turn-trace] [data-slot="disclosure-row-toggle"]',
    'trace quiet line': '[data-trace-part="say"] p, [data-turn-trace] [data-slot="delegate-activity"]',
    'trace peek': '[data-turn-trace] [data-slot="aui_thinking-body"][data-preview] p',
    'routine when': '.portal-routine-when',
    'routine label': '.portal-routine-peek-facts dt, .portal-routine-peek-title span, .portal-routine-peek-open',
    // The chats column's compact header: status chips, the Agents count and the machine name.
    'sidebar chip': '.portal-status-chip, .portal-section-count, .portal-machine-name',
    'trace well': '[data-turn-trace] [data-slot="tool-entry-body"] code, [data-turn-trace] [data-slot="tool-entry-body"] code + span, [data-turn-trace] [data-slot="tool-entry-body"] pre',
    // Pages: titles, descriptions and rows, including the agent page header that sits on the hero art.
    'page title': '[data-page-surface] h1, .agent-management h1',
    'page text': '[data-page-surface] header p, .agent-management header p, .agent-management [data-slot="page-header"] *',
    'settings row': '[data-slot="settings-row"] span, [data-slot="settings-row"] p, .portal-card button',
    'page tab': '.agent-management [role="tab"]'
  }
  const items = await page.evaluate(roles => {
    const out = []
    const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(srgb') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1] }
    for (const [role, sel] of Object.entries(roles)) {
      for (const el of [...document.querySelectorAll(sel)].slice(0, 6)) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        let node; while ((node = walker.nextNode()) && !node.textContent.trim()) {}
        if (!node) continue
        const r = document.createRange(); r.selectNodeContents(node); const b = r.getBoundingClientRect()
        if (b.width < 4 || b.bottom < 0 || b.top > innerHeight) continue
        // Skip text that is not drawn (a collapsed rail fades its labels to nothing).
        let seen = 1
        for (let up = node.parentElement; up && seen > 0.05; up = up.parentElement) {
          const st = getComputedStyle(up)
          seen *= st.visibility === 'hidden' ? 0 : Number(st.opacity)
        }
        if (seen <= 0.05) continue
        // Skip text another surface covers (a page over the sidebar): its ground is not what it sits on.
        const top = document.elementFromPoint(b.x + Math.min(b.width / 2, 6), b.y + b.height / 2)
        if (!top || !(el.contains(top) || top.contains(node.parentElement))) continue
        const s = getComputedStyle(node.parentElement)
        out.push({ role, text: node.textContent.trim().slice(0, 24), x: b.x, y: b.y, w: b.width, h: b.height, fg: parse(s.color), opacity: seen })
      }
    }
    return out
  }, roles)
  const file = await shot(process.env.SHOT || 'contrast')
  fs.writeFileSync(file.replace(/\.png$/, '.json'), JSON.stringify(items))
  log(`${items.length} text samples`)
}
