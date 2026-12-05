// Shoot the open chat's thread (tool rows, approval card) and list the slots it is built from.
export default async ({ page, shot, log }) => {
  await page.waitForTimeout(Number(process.env.WAIT || 1500))
  log(
    await page.evaluate(() => {
      const pick = sel => [...document.querySelectorAll(sel)]
      const desc = e => {
        const b = e.getBoundingClientRect()
        return `${e.dataset.slot} ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} parent=${e.parentElement?.dataset.slot ?? e.parentElement?.className?.toString().slice(0, 40)}`
      }
      return [
        ...pick('[data-slot="card-stack"], [data-slot="card-stack-surface"], [data-slot="card-stack-edge"]').map(desc),
        ...pick('[data-slot*="tool"]').slice(0, 12).map(desc)
      ].join('\n')
    })
  )
  const main = await page.locator('[data-tree-group][data-window-top]:not([data-zone-pane="sessions"])').first().boundingBox().catch(() => null)
  await shot(process.env.SHOT || 'thread', main ? { clip: main } : undefined)
}
