export default async ({ page, log }) => {
  await page.locator('[contenteditable="true"], textarea').first().click()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(2500)
  log(await page.evaluate(() => `skin=${document.documentElement.getAttribute('data-custom-skin')} cssLen=${document.getElementById('hermes-desktop-custom-css')?.textContent.length ?? 0}`))
}
