// Open a page from the global rail by its label (PAGE=Settings by default) and shoot the window.
export default async ({ page, shot, log }) => {
  const name = process.env.PAGE || 'Settings'
  const target = page.getByRole('button', { name, exact: true })
    .or(page.getByRole('link', { name, exact: true }))
  await target.first().click()
  await page.waitForTimeout(Number(process.env.WAIT || 1800))
  log('url', page.url().replace(/^.*#/, '#'))
  log(await page.evaluate(() => [...new Set([...document.querySelectorAll('main [data-slot], [data-slot*="settings"]')].map(e => e.dataset.slot))].slice(0, 40).join(' ')))
  await shot(process.env.SHOT || `page-${name.toLowerCase()}`)
}
