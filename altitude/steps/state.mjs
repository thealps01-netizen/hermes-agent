// Report the active skin and the painters of the main surfaces.
export default async ({ page, shot, log }) => {
  await page.waitForTimeout(1500)
  log(await page.evaluate(() => {
    const r = document.documentElement
    const pick = sel => { const e = document.querySelector(sel); if (!e) return `${sel}: none`; const s = getComputedStyle(e); return `${sel}: bg=${s.backgroundColor} img=${s.backgroundImage.slice(0, 50)}` }
    return [
      `skin=${r.getAttribute('data-custom-skin')} class=${r.className} cssLen=${document.getElementById('hermes-desktop-custom-css')?.textContent.length ?? 0}`,
      pick('body'), pick('[data-slot="sidebar"]'), pick('.portal-machine-agents'), pick('main'), pick('[data-slot="composer"]')
    ].join('\n')
  }))
  await shot(process.env.SHOT || 'state')
}
