// Stop the open chat's running turn (the composer's stop button).
export default async ({ page, log }) => {
  const stop = page.getByRole('button', { name: /stop/i }).last()
  if (await stop.count()) { await stop.click(); log('stopped') } else log('no stop button')
  await page.waitForTimeout(800)
}
