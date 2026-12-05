// For each element matching SEL (default: settings controls), print its computed fill/ink/radius/shadow
// and the stylesheet rules that set its background, to find which rule paints it.
export default async ({ page, log }) => {
  const sels = (process.env.SEL || [
    "[data-slot='segmented-control'] > button[aria-pressed='true']",
    "[data-slot='segmented-control']",
    "[data-slot='switch'][data-state='checked']",
    "[data-slot='portal-card']",
    "[data-slot='settings-page-search']",
    "[data-slot='input']",
    "[data-slot='settings-content']"
  ].join('|')).split('|')
  log(await page.evaluate(sels => sels.map(sel => {
    const el = document.querySelector(sel)
    if (!el) return `${sel}: none`
    const cs = getComputedStyle(el)
    const rules = []
    for (const sheet of document.styleSheets) {
      let rs; try { rs = sheet.cssRules } catch { continue }
      const walk = list => { for (const r of list) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText) { try { if (el.matches(r.selectorText) && /background/.test(r.style.cssText)) rules.push(`${sheet.ownerNode?.tagName === 'STYLE' && sheet.ownerNode.textContent.includes('alt-') ? 'SKIN ' : ''}${r.selectorText.slice(0, 110)} → ${(r.style.background || r.style.backgroundColor).slice(0, 60)}`) } catch {} } } }
      walk(rs)
    }
    return `${sel}\n  bg=${cs.backgroundColor} img=${cs.backgroundImage.slice(0, 60)} ink=${cs.color} r=${cs.borderRadius} shadow=${cs.boxShadow.slice(0, 70)} classes=${el.className.toString().slice(0, 120)}\n  ${rules.slice(-4).join('\n  ')}`
  }).join('\n'), sels))
}
