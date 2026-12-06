// Chat tabs, before and after selecting another one: each tab's title, width, and the widths of its
// parts (lead mark slot, title, close button), so a width change on selection shows which part moves.
// PICK = index of the tab to select (default: the first one that is not active).
export default async ({ page, log }) => {
  const read = () => page.evaluate(() => [...document.querySelectorAll('[data-zone-tabstrip] [role="tab"]')].map((t, i) => {
    const b = t.getBoundingClientRect()
    const parts = [...t.querySelectorAll(':scope *')].filter(e => e.children.length === 0 || e.dataset.slot)
      .map(e => ({ slot: e.dataset.slot || e.tagName.toLowerCase(), w: e.getBoundingClientRect().width, d: getComputedStyle(e).display }))
      .filter(p => p.w > 0 || p.slot.includes('lead') || p.slot.includes('close'))
      .map(p => `${p.slot}:${p.w.toFixed(1)}`).join(' ')
    return { i, active: t.getAttribute('aria-selected') === 'true', title: t.textContent.trim().slice(0, 22), w: b.width, x: b.left, fw: getComputedStyle(t).fontWeight, pad: getComputedStyle(t).paddingInline, parts }
  }))
  const before = await read()
  if (before.length < 2) return log(`tabs: ${before.length}, need 2`)
  const pick = process.env.PICK ? Number(process.env.PICK) : before.findIndex(t => !t.active)
  await page.locator('[data-zone-tabstrip] [role="tab"]').nth(pick).click()
  await page.waitForTimeout(900)
  await page.mouse.move(5, 5)
  await page.waitForTimeout(400)
  const after = await read()
  for (const a of before) {
    const b = after[a.i]
    log(`#${a.i} "${a.title}" ${a.active ? 'A' : '-'}→${b?.active ? 'A' : '-'} w ${a.w.toFixed(1)}→${b?.w.toFixed(1)} x ${a.x.toFixed(0)}→${b?.x.toFixed(0)} fw ${a.fw}→${b?.fw} pad ${a.pad}→${b?.pad}`)
    if (Math.abs(a.w - (b?.w ?? 0)) > 0.5) log(`   before: ${a.parts}\n   after:  ${b?.parts}`)
  }
}
