// Close the demo sandbox's first-run screens: the redesign's "what moved" welcome and the usage-stats
// card (declined). Logs the per-agent new-chat buttons it then sees.
export default async ({ page, log }) => {
  for (const name of ["Let's get to work", 'No thanks']) {
    const button = page.getByRole('button', { name, exact: true })

    if (await button.count()) {
      await button.first().click()
      await page.waitForTimeout(600)
    }
  }

  await page.keyboard.press('Escape')
  log(await page.evaluate(() => [...document.querySelectorAll('button[aria-label^="New chat with this agent"]')].map(b => b.getAttribute('aria-label').replace('New chat with this agent: ', '')).join(', ') || 'no agents yet'))
}
