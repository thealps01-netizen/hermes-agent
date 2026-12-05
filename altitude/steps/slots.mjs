export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const out = []
    const show = (label, el) => { if (!el) { out.push(`${label}: none`); return } const s = getComputedStyle(el); const a = [...el.attributes].filter(x => x.name.startsWith('data-') || x.name === 'aria-selected').map(x => `${x.name}=${x.value.slice(0,20)}`).join(' '); out.push(`${label}: <${el.tagName.toLowerCase()} ${a}> bg=${s.backgroundColor} img=${s.backgroundImage.slice(0,30)} sh=${s.boxShadow.slice(0,40)} r=${s.borderRadius} b=${s.borderTopWidth} ${s.borderTopColor}`) }
    document.querySelectorAll('[data-slot="pane-tab"]').forEach((t, i) => show('tab' + i, t))
    ;['composer-surface','composer-root','composer-dock','user-message','aui_user-message-root','send-button','model-pill','agent-orb'].forEach(s => show(s, document.querySelector(`[data-slot="${s}"]`)))
    show('user-bubble', document.querySelector('[data-role="user"], [data-message-role="user"]'))
    const slots = new Set([...document.querySelectorAll('[data-slot]')].map(e => e.dataset.slot)); out.push('slots: ' + [...slots].join(' '))
    return out.join('\n')
  }))
}
