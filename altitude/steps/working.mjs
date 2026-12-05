// Open a chat whose turn is working (TEXT: part of its title, default "Last Phalanx") and shoot the
// stage at several moments (working-<n>.png), cropped to the transcript and the composer.
export default async ({ page, shot, log }) => {
  const text = process.env.TEXT || 'Last Phalanx'
  // The seed step leaves the last chat it sent open; click its row only when the list shows it.
  const row = page.locator('.portal-session-open').filter({ hasText: text }).first()
  if (await row.count()) await row.click()
  const stage = await page.locator('[data-tree-group][data-zone-pane="workspace"]').boundingBox()
  for (const [i, wait] of [600, 1400, 3000].entries()) {
    await page.waitForTimeout(wait)
    await page.mouse.move(5, 5)
    await shot(`working-${i}`, { clip: stage })
  }
  log(await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-tree-group][data-zone-pane="workspace"] [data-slot]')].map(e => e.dataset.slot).filter(s => /think|work|stream|status|progress|activity|shimmer|pending|running|spinner|loader/i.test(s)))].join(' ')))
}
