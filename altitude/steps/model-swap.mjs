// Model pill name swap, end to end: open the model menu, pick another model, record the Type transition.
const state = page =>
  page.evaluate(() => {
    const pill = document.querySelector('[data-testid="model-pill"]')
    const swap = pill?.querySelector('.portal-composer-swap')
    return {
      aria: pill?.getAttribute('aria-label'),
      transitioning: swap?.getAttribute('data-transitioning') === 'true',
      text: swap?.querySelector('.portal-type-new')?.textContent ?? swap?.textContent,
      overflowOk: swap ? swap.scrollWidth <= swap.parentElement.clientWidth + 1 : null
    }
  })

export default async ({ page, shot, log }) => {
  const pill = page.locator('[data-testid="model-pill"]')
  await pill.waitFor({ timeout: 15000 })
  log('before', JSON.stringify(await state(page)))
  const box = await pill.boundingBox()
  const clip = { x: box.x - 20, y: box.y - 6, width: box.width + 200, height: box.height + 12 }
  await pill.click()
  await page.waitForTimeout(1200)
  const options = await page.evaluate(() =>
    [...document.querySelectorAll('[role="menuitemradio"], [role="menuitem"], [role="option"]')]
      .map(e => e.textContent.trim().slice(0, 50))
      .filter(Boolean)
  )
  log('options', options.join(' | '))
  const current = (await state(page)).text
  const wanted = process.env.MODEL
  const pick = wanted ?? options.find(o => o && !o.startsWith(current) && !/settings|add|manage|more|search|refresh|edit|custom|api|anthropic/i.test(o))
  if (!pick) {
    log('no other model to pick')
    await page.keyboard.press('Escape')
    return
  }
  log('pick', pick)
  if (process.env.GROUP) {
    await page.getByText(process.env.GROUP, { exact: true }).first().click()
    await page.waitForTimeout(600)
  }
  await page.getByRole('menuitemradio', { name: pick }).or(page.getByRole('menuitem', { name: pick })).or(page.getByRole('option', { name: pick })).first().click({ timeout: 8000 })
  const t0 = Date.now()
  for (const t of [60, 250, 600, 1200]) {
    while (Date.now() - t0 < t) await page.waitForTimeout(5)
    log(`${t}ms`, JSON.stringify(await state(page)))
    await shot(`model-${t}`, { clip })
  }
}
