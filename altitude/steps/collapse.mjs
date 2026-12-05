// Fold every agent's chat list so all cards sit together for a look.
export default async ({ page, log }) => {
  const btns = page.locator('[data-slot="agent-heading"] button[aria-expanded="true"]')
  for (let i = 0; i < 6 && (await btns.count()) > 0; i++) {
    await btns.first().click({ force: true }).catch(() => {})
    await page.waitForTimeout(300)
  }
  log('open left', await btns.count())
}
