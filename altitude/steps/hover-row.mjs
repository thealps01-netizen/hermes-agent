// Hover the first chat row under an open agent card and shoot the sidebar around it as SHOT; report
// the row's box, its background while hovered, and the text's box inside it.
export default async ({ page, log, shot }) => {
  const row = page.locator('.portal-sidebar .portal-session-row, .portal-sidebar [data-slot="session-row"]').first()
  const box = await row.boundingBox()
  if (!box) return log('no chat row')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.waitForTimeout(400)
  log(await row.evaluate(e => {
    const b = e.getBoundingClientRect(); const c = getComputedStyle(e)
    const t = [...e.querySelectorAll('*')].find(x => x.children.length === 0 && x.textContent.trim())?.getBoundingClientRect()
    return `row ${b.left.toFixed(0)},${b.top.toFixed(0)} ${b.width.toFixed(0)}x${b.height.toFixed(0)} bg=${c.backgroundColor}` + (t ? ` text top-gap=${(t.top - b.top).toFixed(1)} bottom-gap=${(b.bottom - t.bottom).toFixed(1)}` : '')
  }))
  await shot(process.env.SHOT || 'hover-row', { clip: { x: Math.max(0, box.x - 20), y: Math.max(0, box.y - 60), width: box.width + 40, height: box.height + 120 }, scale: 'device' })
}
