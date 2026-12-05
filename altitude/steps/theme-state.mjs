// The active theme, mode, injected theme CSS size and stored theme/mode picks (Altitude: night is dark mode, day light).
export default async ({ page, log }) => log(await page.evaluate(() => {
  const r = document.documentElement
  const css = document.querySelector('style[data-hermes-skin-c-s-s], style[data-hermes-skin-css]')?.textContent || [...document.querySelectorAll('style')].find(s => s.textContent.includes('--alt-window'))?.textContent || ''
  return `theme=${r.dataset.hermesTheme} mode=${r.dataset.hermesMode} class="${r.className}" custom=${'customSkin' in r.dataset} altCss=${css.length} stored=${localStorage.getItem('hermes-desktop-theme-v2')}/${localStorage.getItem('hermes-desktop-mode-v1')}`
}))
