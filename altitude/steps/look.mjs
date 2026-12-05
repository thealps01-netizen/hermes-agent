// Switch the sandbox app's skin via its own appearance storage (the Settings picker writes the same keys).
export default async ({ page, log }) => {
  const name = process.env.SKIN || 'altitude'
  log('before', await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /theme|skin|mode/i.test(k)).map(([k, v]) => [k, v.slice(0, 80)]))))
  await page.evaluate(name => {
    for (const k of Object.keys(localStorage)) {
      if (k === 'hermes-desktop-theme-v2') localStorage.setItem(k, name)
      if (/profile.*skin|skin.*profile/i.test(k)) { try { const o = JSON.parse(localStorage.getItem(k)); for (const p of Object.keys(o)) o[p] = name; localStorage.setItem(k, JSON.stringify(o)) } catch {} }
    }
    if (!localStorage.getItem('hermes-desktop-theme-v2')) localStorage.setItem('hermes-desktop-theme-v2', name)
  }, name)
  await page.reload()
  await page.waitForTimeout(8000)
  log('now', await page.evaluate(() => `${document.documentElement.dataset.hermesTheme} ${document.documentElement.className}`))
}
