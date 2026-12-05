// Baseline: open the running subagent GOAL from the parent chat's delegate card (Hermes' own watch
// window), then screenshot every app window and report each one's tool-card text.
export default async ({ page, log, shot }) => {
  const goal = process.env.GOAL || 'Measure contrast'
  await page.locator('[role="tab"]').filter({ hasText: 'Prepare the release' }).first().click()
  await page.waitForTimeout(1500)
  const ctx = page.context()
  const before = ctx.pages().length
  // The delegate card's goal button, inside the parent's transcript (data-conversation-scaffold row).
  const hit = await page.evaluate(g => {
    const rows = [...document.querySelectorAll('[data-conversation-scaffold] button')].filter(b => b.textContent.includes(g) && b.getBoundingClientRect().width > 0)
    rows.at(-1)?.click()
    return rows.length
  }, goal)
  log(`delegate card buttons: ${hit}`)
  for (let i = 0; i < 20 && ctx.pages().length === before; i++) await page.waitForTimeout(500)
  await page.waitForTimeout(4000)
  const pages = ctx.pages()
  log(`windows ${before} -> ${pages.length}`)
  const w = pages[pages.length - 1]
  if (w !== page) {
    log(`watch window url: ${w.url().slice(0, 120)}`)
    log(await w.evaluate(() => document.body.innerText.split('\n').filter(Boolean).slice(0, 12).join(' | ')))
    await w.screenshot({ path: process.env.OUT })
  }
}
