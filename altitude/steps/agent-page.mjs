// Open an agent's page (AGENT=Hermes by default) from its sidebar card menu, then shoot it.
export default async ({ page, shot, log }) => {
  const name = process.env.AGENT || 'Hermes'
  await page.keyboard.press('Escape')
  const group = page.locator(`[data-slot="agent-group"][aria-label^="${name}"]`).first()
  await group.locator('[data-slot="agent-heading"]').hover()
  // The card's own menu ("…") offers the agent page; Agent settings opens it too.
  const menu = group.getByRole('button', { name: /^Agent actions/ }).first()
  await menu.click()
  await page.waitForTimeout(400)
  const item = page.getByRole('menuitem', { name: 'View and manage agent' }).first()
  log('menu item:', (await item.textContent())?.trim())
  await item.click()
  await page.waitForTimeout(Number(process.env.WAIT || 2200))
  await page.mouse.move(5, 5)
  log(await page.evaluate(() => {
    const h = document.querySelector('.portal-page-hero')
    if (!h) return 'no hero'
    const cs = getComputedStyle(h)
    return `hero cover=${h.dataset.agentCover} art=${h.dataset.art} bg=${cs.backgroundImage.slice(0, 70)} opacity=${cs.opacity} blend=${cs.mixBlendMode}`
  }))
  await shot(process.env.SHOT || `agent-${name.toLowerCase()}`)
}
