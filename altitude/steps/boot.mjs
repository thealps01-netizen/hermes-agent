export default async ({ page, shot, log }) => {
  await page.setViewportSize({ width: 1480, height: 980 }).catch(() => {})
  log('url', page.url())
  log('title', await page.title())
  log('shell', await page.evaluate(() => [document.documentElement.dataset.shell, document.documentElement.className, document.documentElement.getAttribute('data-custom-skin')]))
  await shot('00-boot')
}
