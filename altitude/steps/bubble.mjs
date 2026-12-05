export default async ({ log, page }) => {
  log(await page.evaluate(() => {
    const t = document.querySelector('[data-slot="aui_user-message-text"]'); const out = []
    let e = t; for (let i = 0; e && i < 6; i++, e = e.parentElement) { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); out.push(`${e.tagName.toLowerCase()}[${e.dataset.slot || ''}] ${Math.round(r.width)}x${Math.round(r.height)} bg=${s.backgroundColor} img=${s.backgroundImage.slice(0,25)} pad=${s.padding} r=${s.borderRadius} disp=${s.display}`) }
    return out.join('\n')
  }))
}
