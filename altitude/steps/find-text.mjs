// Find the element whose own text is TEXT and print it with its ancestors: slot/class, box, overflow,
// radius, border and inline mask/clip, so the container that cuts it can be found.
export default async ({ page, log }) => {
  log(await page.evaluate(text => {
    const hit = [...document.querySelectorAll('body *')].find(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === text))
    if (!hit) return `no element with text "${text}"`
    const out = []
    for (let el = hit, i = 0; el && i < 14; el = el.parentElement, i++) {
      const b = el.getBoundingClientRect(); const cs = getComputedStyle(el)
      out.push(`${i} <${el.tagName.toLowerCase()} ${el.dataset.slot ? 'slot=' + el.dataset.slot : ''} .${el.className?.toString().split(' ').slice(0, 4).join('.')}> x=${Math.round(b.left)}..${Math.round(b.right)} y=${Math.round(b.top)}..${Math.round(b.bottom)} ov=${cs.overflow} r=${cs.borderRadius} bd=${cs.borderWidth} mask=${cs.maskImage.slice(0, 40)} clip=${cs.clipPath.slice(0, 30)} pb=${cs.paddingBottom} mb=${cs.marginBottom}`)
    }
    return out.join('\n')
  }, process.env.TEXT))
}
