// Inside the running step of the live run card, list every drawn box (fill, border, inset ring or
// ::before lift) with its left/right edge, so misaligned edges can be read off.
export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const row = document.querySelector('[data-tool-group][data-tool-group-live] [data-tool-row]:has(.glyph-spinner)')
    if (!row) return 'no running step'
    const alpha = c => { const m = c.match(/\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].replace(/^srgb /, '').split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1 }
    const out = []
    for (const el of [row, ...row.querySelectorAll('*')]) {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue
      const cs = getComputedStyle(el)
      const marks = []
      if (alpha(cs.backgroundColor) > 0.03) marks.push(`fill ${cs.backgroundColor}`)
      for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs[`border${s}Width`]) > 0 && alpha(cs[`border${s}Color`]) > 0.03) marks.push(`border-${s.toLowerCase()}`)
      if (cs.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px/.test(cs.boxShadow)) marks.push(`shadow ${cs.boxShadow.slice(0, 50)}`)
      const bf = getComputedStyle(el, '::before')
      if (bf.content !== 'none' && (alpha(bf.backgroundColor) > 0.03 || parseFloat(bf.borderTopWidth) > 0 || bf.borderTopStyle !== 'none' && parseFloat(bf.borderBottomWidth) > 0)) marks.push(`::before inset=${bf.inset} bg=${bf.backgroundColor} bb=${bf.borderBottomWidth}`)
      const af = getComputedStyle(el, '::after')
      if (af.content !== 'none' && (parseFloat(af.borderBottomWidth) > 0 || parseFloat(af.borderTopWidth) > 0 || alpha(af.backgroundColor) > 0.03) && el !== row) marks.push(`::after inset=${af.inset} bg=${af.backgroundColor}`)
      if (marks.length) out.push(`${el.tagName.toLowerCase()}${el.dataset.slot ? '[' + el.dataset.slot + ']' : ''}.${el.className?.toString().split(' ').slice(0, 3).join('.')} x=${b.left.toFixed(0)}..${b.right.toFixed(0)} y=${b.top.toFixed(0)}..${b.bottom.toFixed(0)} pl=${cs.paddingLeft} ml=${cs.marginLeft} :: ${marks.join(' | ')}`)
    }
    return out.join('\n')
  }))
}
