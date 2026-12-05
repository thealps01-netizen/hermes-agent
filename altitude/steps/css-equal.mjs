// Prove the nested customCSS paints exactly like the flat one on the current screen: swap the live
// custom stylesheet's text for FLAT, record every element's computed style (and its ::before/::after),
// swap in NEST, record again, compare, then put the original text back. Prints the count of elements
// compared and every difference (first 20).
import fs from 'node:fs'

export default async ({ page, log }) => {
  const flat = fs.readFileSync(process.env.FLAT, 'utf8')
  const nest = fs.readFileSync(process.env.NEST, 'utf8')
  const result = await page.evaluate(async ([flat, nest]) => {
    const node = document.getElementById('hermes-desktop-custom-css')
    const original = node.textContent
    // Transitions and animations would be caught mid-way after a swap; stop them while comparing.
    const still = document.createElement('style')
    still.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'
    document.head.append(still)
    const props = ['color', 'background-color', 'background-image', 'border-top-color', 'border-top-width', 'border-radius', 'box-shadow', 'padding', 'margin', 'width', 'height', 'display', 'position', 'opacity', 'transform', 'rotate', 'font-size', 'font-weight', 'letter-spacing', 'text-transform', 'mask-image', 'inset', 'gap', 'order', 'visibility', 'white-space', 'filter', 'content']
    const els = [...document.querySelectorAll('body *')]
    const snap = () => els.map(e => ['', '::before', '::after'].map(p => { const cs = getComputedStyle(e, p || null); return props.map(k => cs.getPropertyValue(k)).join('|') }).join('#'))
    const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
    node.textContent = flat; await frame(); const a = snap()
    node.textContent = nest; await frame(); const b = snap()
    node.textContent = original; still.remove(); await frame()
    const diffs = []
    a.forEach((v, i) => { if (v !== b[i]) { const pa = v.split('#'), pb = b[i].split('#'); const which = pa.findIndex((x, j) => x !== pb[j]); const fa = pa[which].split('|'), fb = pb[which].split('|'); const k = fa.findIndex((x, j) => x !== fb[j]); diffs.push(`<${els[i].tagName.toLowerCase()} .${els[i].className.toString().slice(0, 40)}>${['', '::before', '::after'][which]} ${props[k]}: ${fa[k].slice(0, 50)} → ${fb[k].slice(0, 50)}`) } })
    return `compared ${els.length} elements x3; differences: ${diffs.length}\n${diffs.slice(0, 20).join('\n')}`
  }, [flat, nest])
  log(result)
}
