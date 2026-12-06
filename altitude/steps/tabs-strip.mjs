// The tab strip: shoot it (tabs-<SHOT>.png) and print each tab's box, fill, border, shadow, title
// clipping and what it holds, so a tab that does not read as a tab shows up in numbers.
export default async ({ page, log }) => {
  await page.mouse.move(900, 700)
  await page.waitForTimeout(300)
  const strip = page.locator('[data-zone-tabstrip]').first()
  const sb = await strip.boundingBox()
  if (!sb) return log('no tab strip')
  log(await page.evaluate(() =>
    [...document.querySelectorAll('[data-zone-tabstrip] [data-slot="pane-tab"]')].filter(t => t.getClientRects().length).map(t => {
      const s = getComputedStyle(t), b = t.getBoundingClientRect()
      const title = t.querySelector('[data-slot="pane-tab-title"], .truncate, span')
      const ts = title ? getComputedStyle(title) : null
      return `${t.dataset.active === 'true' ? '*' : ' '} "${t.innerText.trim().slice(0, 30)}" ${b.width | 0}x${b.height | 0} bg=${s.backgroundColor} border=${s.borderTopWidth} ${s.borderTopColor} shadow=${s.boxShadow.slice(0, 50)} overflow=${ts?.textOverflow} kids=${[...t.querySelectorAll('svg, i, img, [data-slot]')].map(e => e.dataset.slot || e.tagName.toLowerCase()).join(',')}`
    }).join('\n')
  ))
  await page.screenshot({ path: `.altitude-sandbox/shots/tabs-${process.env.SHOT ?? 'now'}.png`, clip: { x: sb.x, y: sb.y - 4, width: sb.width, height: sb.height + 8 } })
}
