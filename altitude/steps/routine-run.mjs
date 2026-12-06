// In the open routine peek, press Run now, then print each row's state every 300ms for a few seconds,
// so the running dots can be seen while the run is live. SHOT_AT=<ms> also saves a screenshot then.
export default async ({ page, log }) => {
  const run = page.locator('.portal-routine-peek').getByRole('button', { name: 'Run now' })
  if (!(await run.count())) return log('no open peek')
  await run.click()
  const rows = page.locator('[data-section="routines"] [data-routine-state]')
  const shotAt = Number(process.env.SHOT_AT ?? -1)
  for (let t = 0; t <= 6000; t += 300) {
    const states = []
    for (let i = 0; i < (await rows.count()); i++) states.push(await rows.nth(i).getAttribute('data-routine-state'))
    log(`${t}ms ${states.join(' ')}`)
    if (shotAt >= 0 && t >= shotAt && t < shotAt + 300) {
      await page.mouse.move(2, 2)
      await page.screenshot({ path: '.altitude-sandbox/shots/routine-running.png' })
    }
    await page.waitForTimeout(300)
  }
}
