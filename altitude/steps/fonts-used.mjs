// Which font each kind of text actually renders in (CDP platform fonts), and its computed family/size.
export default async ({ page, log }) => {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable')
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
  const out = []
  for (const [label, sel] of [['band title', '[data-slot="portal-title-band"] span'], ['Chats heading', '.portal-sidebar h1, .portal-sidebar h2'], ['agent name', '.portal-agent-name'], ['chat text', '[data-role="assistant"] p, .aui-md p, [data-slot="aui_assistant-message-content"] p'], ['composer', '[contenteditable="true"]'], ['tab', '[data-slot="pane-tab"]'], ['status line', '[data-slot="portal-status-bar-items"] > *'], ['run card', '[data-tool-group] [data-drawer-summary]']]) {
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel }).catch(() => ({ nodeId: 0 }))
    if (!nodeId) { out.push(`${label}: none`); continue }
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
    const cs = await page.evaluate(s => { const e = document.querySelector(s); const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight}` }, sel)
    out.push(`${label.padEnd(14)} ${cs.padEnd(8)} ${fonts.map(f => `${f.familyName}${f.isCustomFont ? '*' : ''}(${f.glyphCount})`).join(', ')}`)
  }
  log(out.join('\n'))
}
