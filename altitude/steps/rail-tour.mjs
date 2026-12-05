// Visit every page of the global rail (except Settings, toured separately) and shoot each (PREFIX-<n>.png).
export default async ({ page, shot, log }) => {
  await page.keyboard.press('Escape')
  const nav = page.locator('[data-slot="global-nav"]')
  const names = (await nav.locator('a, button').evaluateAll(els =>
    els.map(e => (e.getAttribute('aria-label') || e.textContent || '').trim()).filter(Boolean)
  )).filter((n, i, all) => all.indexOf(n) === i && !/settings|collapse|expand|resize|search|new chat|notification|usage|account/i.test(n))
  log('pages', names.join(' | '))
  for (const [i, name] of names.entries()) {
    const target = nav.locator('a, button').filter({ hasText: name }).first()
    if (!(await target.count())) continue
    await target.click().catch(() => {})
    await page.waitForTimeout(Number(process.env.WAIT || 1800))
    await page.mouse.move(5, 5)
    await shot(`${process.env.PREFIX || 'rail'}-${i}`)
    log(`${i} ${name}`)
  }
}
