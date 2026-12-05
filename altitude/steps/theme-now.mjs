export default async ({ page, log }) => log(await page.evaluate(() => `${document.documentElement.dataset.hermesTheme} ${document.documentElement.className}`))
