// Drop the sandbox app's cached copy of the backend skins and reload, so it fetches the installed
// skin files again (the cache otherwise keeps serving an older customCSS).
export default async ({ page, log }) => {
  await page.evaluate(() => localStorage.removeItem('hermes-desktop-backend-themes-v1'))
  await page.reload()
  await page.waitForTimeout(9000)
  log(await page.evaluate(() => [...document.styleSheets].filter(s => /custom/.test(s.ownerNode?.id || '')).map(s => `${document.documentElement.dataset.hermesTheme}: customCSS ${s.ownerNode.textContent.length} chars`).join('\n') || 'no custom css'))
}
