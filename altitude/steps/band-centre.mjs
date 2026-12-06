// Are the band's Back and Forward centred over the rail's icon column? Shoots the band's left end and
// the rail's first icons (band-centre-<SHOT>.png) and measures in the shot's pixels: the drawn arrows'
// left and right ends (pixels in the band rows that differ from the band at x=1) against the rail's
// icon column (the drawn extents of the rail's nav icons, below the logo). Logs both centres and the
// offset. Run with the rail folded and open (RAIL=open) to see both.
export default async ({ page, log }) => {
  const name = process.env.SHOT ?? 'now'
  const badge = page.locator('[data-slot="global-nav-badge"]')
  const wasOpen = (await badge.getAttribute('aria-expanded')) === 'true'
  const want = process.env.RAIL === 'open'
  if (wasOpen !== want) { await badge.click(); await page.waitForTimeout(900) }
  await page.mouse.move(900, 600)
  await page.waitForTimeout(400)
  const r = await page.evaluate(() => {
    const band = document.querySelector('[data-slot="portal-title-band"]').getBoundingClientRect()
    const nav = document.querySelector('[data-slot="global-nav"]')
    // The rail's page icons: the glyphs inside its labelled page buttons (Chats, Agents and the rest),
    // not the logo, the + or the corner dot.
    // (codicon glyphs or Tabler svgs, whichever icon set is on; a collapsed search button's stray svg
    // has a zero-width button and is left out).
    const icons = [...nav.querySelectorAll('button[aria-label], a[aria-label]')]
      .filter(b => b.getBoundingClientRect().width > 8 && b.dataset.slot !== 'global-nav-badge')
      .map(b => b.querySelector('.codicon, svg'))
      .filter(g => g && g.getClientRects().length)
      .slice(0, 6)
    const xs = icons.map(s => { const b = s.getBoundingClientRect(); return (b.left + b.right) / 2 })
    const sorted = [...xs].sort((a, b) => a - b)
    // The median: an open rail can move one button (search) out of the column.
    return { bandH: band.height, iconCentre: sorted[Math.floor(sorted.length / 2)], iconSpread: Math.max(...xs) - Math.min(...xs), icons: icons.length }
  })
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 160, height: Math.round(r.bandH) } })
  await page.screenshot({ path: `.altitude-sandbox/shots/band-centre-${name}.png`, clip: { x: 0, y: 0, width: 220, height: 200 } })
  // Decode the band strip in the page (a canvas reads the PNG).
  const ends = await page.evaluate(async b64 => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data
    const px = (x, y) => d.slice((y * c.width + x) * 4, (y * c.width + x) * 4 + 3)
    const differs = (x, y) => { const a = px(x, y), z = px(1, y); return Math.max(...a.map((v, i) => Math.abs(v - z[i]))) > 40 }
    const cols = []
    for (let x = 2; x < 120; x++) for (let y = 4; y < c.height - 4; y++) if (differs(x, y)) { cols.push(x); break }
    // The pair is the first two runs of inked columns (the arrows' glyphs stand about 15px apart); stop
    // at a gap wider than 20px, which is where the agent menu's plus starts (about 25px on).
    let end = cols[0]
    for (const x of cols) { if (x - end > 20) break; end = x }
    return { left: cols[0], right: end + 1 }
  }, png.toString('base64'))
  const pair = (ends.left + ends.right) / 2
  log(`rail ${want ? 'open' : 'folded'}: arrows ${ends.left}..${ends.right} centre ${pair.toFixed(1)}; icon column centre ${r.iconCentre.toFixed(1)} (${r.icons} icons, spread ${r.iconSpread.toFixed(1)}); off by ${(pair - r.iconCentre).toFixed(1)}px`)
  if (wasOpen !== want) { await badge.click(); await page.waitForTimeout(700) }
}
