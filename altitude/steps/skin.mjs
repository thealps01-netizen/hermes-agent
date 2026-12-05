// Switch the sandbox app's skin the way a user does: type `/skin <name>` in the composer.
export default async ({ page, log }) => {
  const name = process.env.SKIN || 'altitude'
  const box = page.locator('[contenteditable="true"], textarea').first()
  await box.click()
  await page.keyboard.type(`/skin ${name}`)
  await page.waitForTimeout(400)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1500)
  log(await page.evaluate(() => `skin=${document.documentElement.getAttribute('data-custom-skin')} cssLen=${document.getElementById('hermes-desktop-custom-css')?.textContent.length ?? 0}`))
}
