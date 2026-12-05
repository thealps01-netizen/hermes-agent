// Answer a pending approval with Reject, so a scripted command never runs.
export default async ({ page, log }) => {
  const reject = page.locator('[data-slot="tool-approval-stack"]').getByRole('button', { name: /^reject/i })
  if (await reject.count()) { await reject.first().click(); await page.waitForTimeout(1200); log('rejected') } else log('no pending approval')
  log('left:', await page.locator('[data-slot="tool-approval-stack"] [data-slot="card-stack-surface"]').count())
}
