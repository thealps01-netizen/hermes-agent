// Sliding tab card, end to end: open a second chat tab, switch between the two, and record the
// card's box over time (it must travel from the old tab to the new one) plus frames for a look.
const tabs = page => page.locator('[data-zone-tabstrip] [data-slot="pane-tab"]')

const read = page =>
  page.evaluate(() => {
    const strip = document.querySelector('[data-zone-tabstrip] [role="tablist"]')
    const card = strip?.querySelector('[data-slot="pane-tab-glide"]')
    const active = strip?.querySelector('[data-slot="pane-tab"][data-active="true"]')
    if (!card || !active) return null
    const c = card.getBoundingClientRect()
    const a = active.getBoundingClientRect()
    return { cardX: Math.round(c.left), cardW: Math.round(c.width), tabX: Math.round(a.left), tabW: Math.round(a.width), tabBg: getComputedStyle(active).backgroundColor }
  })

export default async ({ page, shot, log }) => {
  // A second tab: Ctrl+T opens another chat tab of the kind in view (tree-group's "+" mirrors it).
  if ((await tabs(page).count()) < 2) {
    await page.locator('[contenteditable="true"], textarea').first().click()
    await page.keyboard.press('Control+t')
    await page.waitForTimeout(1500)
  }
  log('tabs', await tabs(page).count())
  log('settled', JSON.stringify(await read(page)))
  const box = await page.locator('[data-zone-tabstrip]').first().boundingBox()
  const clip = { x: box.x, y: box.y - 4, width: Math.min(box.width, 700), height: box.height + 8 }
  const other = tabs(page).filter({ hasNot: page.locator('[data-active="true"]') })
  const target = (await tabs(page).nth(0).getAttribute('data-active')) === 'true' ? tabs(page).nth(1) : tabs(page).nth(0)
  await target.click()
  const t0 = Date.now()
  const samples = []
  for (const t of [0, 60, 120, 200, 320, 500]) {
    while (Date.now() - t0 < t) await page.waitForTimeout(5)
    samples.push({ t: Date.now() - t0, ...(await read(page)) })
    await shot(`glide-${t}`, { clip })
  }
  log(samples.map(s => `${s.t}ms card ${s.cardX}+${s.cardW} → tab ${s.tabX}+${s.tabW}`).join('\n'))
  log('active tab own bg', samples.at(-1)?.tabBg, other ? '' : '')
}
