// Expand the sidebar's agent groups named in OPEN (comma list, default "emh,Hermes"), move the pointer away,
// and print each agent card's box and its group's pseudo-elements, for a corner check. SCROLL=<px> scrolls
// the chat list after expanding.
export default async ({ page, log }) => {
  const names = (process.env.OPEN ?? 'emh,Hermes').split(',')
  for (const name of names) {
    const card = page.locator('.portal-sidebar [data-slot="agent-heading"]').filter({ hasText: name }).first()
    if (!(await card.count())) continue
    const expand = card.getByRole('button', { name: /^Expand:/ })
    if (await expand.count()) await expand.click()
    await page.waitForTimeout(400)
  }
  if (process.env.SCROLL) await page.evaluate(y => { const s = document.querySelector('.portal-sidebar [data-radix-scroll-area-viewport], .portal-sidebar [data-slot="scroll-area-viewport"]') || [...document.querySelectorAll('.portal-sidebar *')].find(e => e.scrollHeight > e.clientHeight + 20 && getComputedStyle(e).overflowY !== 'visible'); if (s) s.scrollTop = y }, Number(process.env.SCROLL))
  await page.mouse.move(900, 600)
  await page.waitForTimeout(500)
  log(await page.evaluate(() => [...document.querySelectorAll('.portal-sidebar [data-slot="agent-heading"]')].map(c => {
    const b = c.getBoundingClientRect()
    const g = c.parentElement
    const pe = (e, p) => { const s = getComputedStyle(e, p); return s.content === 'none' ? '' : `${p} bg=${s.backgroundColor}/${s.backgroundImage.slice(0, 30)} pos=${s.position} inset=${s.top},${s.right},${s.bottom},${s.left} size=${s.width}x${s.height} radius=${s.borderRadius} shadow=${s.boxShadow.slice(0, 50)} mask=${s.maskImage.slice(0, 40)}` }
    return `${c.innerText.split('\n')[0]} ${b.left | 0},${b.top | 0} ${b.width | 0}x${b.height | 0} sticky=${getComputedStyle(c).position} top=${getComputedStyle(c).top} | card ${pe(c, '::after')} | group ${pe(g, '::before')} ${pe(g, '::after')}`
  }).join('\n')))
}
