// Which visible text on the current screen uses each font role: display (the redesign's Oswald
// stack) vs the rest, so a font trial knows what it is changing. Prints up to 12 display samples.
export default async ({ page, log }) => log(await page.evaluate(() => {
  const q = s => s.split(',')[0].trim().replace(/["']/g, '')
  const disp = q(getComputedStyle(document.documentElement).getPropertyValue('--portal-font-display'))
  const seen = []
  for (const e of document.querySelectorAll('body *')) {
    if (!e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
    const b = e.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight) continue
    const c = getComputedStyle(e)
    if (q(c.fontFamily) === disp) seen.push(`"${e.textContent.trim().slice(0, 24)}" ${c.fontSize} ${c.fontWeight}`)
  }
  return `display=${disp}\n${seen.slice(0, 12).join('\n') || 'none on screen'}`
}))
