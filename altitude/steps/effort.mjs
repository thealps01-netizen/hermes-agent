// Composer pills, end to end: pick another effort level from the effort pill's menu and record the
// label's Type transition and the ladder's lit rungs over time.
const pillState = page =>
  page.evaluate(() => {
    const pill = document.querySelector('[data-testid="reasoning-pill"]')
    if (!pill) return null
    const ladder = pill.querySelector('[data-slot="effort-ladder"]')
    const swap = pill.querySelector('.portal-composer-swap')
    return {
      label: pill.getAttribute('aria-label'),
      rungs: ladder ? `${ladder.querySelectorAll('[data-on]').length}/${ladder.children.length}` : 'none',
      lit: ladder ? [...ladder.children].map(r => Number(getComputedStyle(r).opacity).toFixed(2)).join(' ') : '',
      transitioning: swap?.getAttribute('data-transitioning') === 'true',
      newText: swap?.querySelector('.portal-type-new')?.textContent ?? swap?.textContent
    }
  })

export default async ({ page, shot, log }) => {
  const pill = page.locator('[data-testid="reasoning-pill"]')
  await pill.waitFor({ timeout: 15000 })
  log('before', JSON.stringify(await pillState(page)))
  const box = await pill.boundingBox()
  const clip = { x: box.x - 140, y: box.y - 6, width: box.width + 150, height: box.height + 12 }
  await shot('effort-before', { clip })
  await pill.click()
  const target = process.env.EFFORT || 'Max'
  const item = page.getByRole('menuitemradio', { exact: true, name: target })
  await item.waitFor({ timeout: 10000 })
  await item.click()
  const t0 = Date.now()
  for (const t of [40, 150, 300, 500, 900]) {
    while (Date.now() - t0 < t) await page.waitForTimeout(5)
    log(`${t}ms`, JSON.stringify(await pillState(page)))
    await shot(`effort-${t}`, { clip })
  }
}
