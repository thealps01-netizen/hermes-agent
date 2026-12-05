// Shoot the live run card twice: with the running step closed, then opened to show its command.
export default async ({ page, log, shot }) => {
  const card = page.locator('[data-tool-group][data-tool-group-live]').last()
  await card.scrollIntoViewIfNeeded()
  await page.mouse.move(5, 5)
  const clip = async () => { const b = await card.boundingBox(); return { x: b.x - 16, y: b.y - 12, width: b.width + 32, height: b.height + 24 } }
  await shot('step-closed', { clip: await clip() })
  await card.locator('[data-tool-row]:has(.glyph-spinner) [data-slot="disclosure-row-toggle"]').first().click()
  await page.waitForTimeout(600)
  await page.mouse.move(5, 5)
  await page.waitForTimeout(300)
  log(await card.evaluate(g => { const row = g.querySelector('[data-tool-row]:has(.glyph-spinner)'); const line = row?.querySelector(':scope > div > [data-slot="disclosure-row"]'); const lift = line && getComputedStyle(line, '::before'); const b = line?.getBoundingClientRect(); const rb = row?.getBoundingClientRect(); return `row ${Math.round(rb?.height)}px tall; lift on the step line: ${lift?.content !== 'none'} (${Math.round(b?.height)}px line)` }))
  await shot('step-open', { clip: await clip() })
}
