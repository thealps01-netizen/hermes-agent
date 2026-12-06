// Open the Overview pane's first routine peek (the theme's --portal-routine-peek) and print the rows'
// states and the peek's box, so a screenshot can follow. ROW=<n> picks another row (0-based).
export default async ({ page, log }) => {
  const rows = page.locator('[data-section="routines"] [data-routine-state]')
  const count = await rows.count()
  if (!count) return log('no routine peek rows (is the switch on and the Overview pane open?)')
  const states = []
  for (let i = 0; i < count; i++) states.push(`${await rows.nth(i).getAttribute('data-routine-state')}: ${(await rows.nth(i).innerText()).replace(/\n/g, ' | ')}`)
  log(states.join('\n'))
  await rows.nth(Number(process.env.ROW ?? 0)).click()
  await page.waitForTimeout(400)
  const peek = page.locator('.portal-routine-peek')
  const box = await peek.boundingBox()
  log(box ? `peek ${box.x | 0} ${box.y | 0} ${box.width | 0} ${box.height | 0}` : 'no peek')
  log((await peek.innerText()).replace(/\n+/g, ' / '))
}
