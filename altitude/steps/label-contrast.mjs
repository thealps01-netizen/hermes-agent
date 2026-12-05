// Contrast of the machine label's texts against the sheet fill behind them (day: solid; night: the
// gradient sampled at the label's height).
export default async ({ page, log }) => log(await page.evaluate(() => {
  const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
  const rgb = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data] }
  const sheet = document.querySelector('.portal-sidebar'); const sb = sheet.getBoundingClientRect()
  const bgImg = getComputedStyle(sheet).backgroundImage
  return [...document.querySelectorAll('.portal-machine-name, .portal-machine-status')].map(e => {
    const b = e.getBoundingClientRect(); let bg
    if (bgImg !== 'none') { const t = (b.top + b.height / 2 - sb.top) / sb.height; const stops = [...bgImg.matchAll(/rgba?\([^)]+\)\s*([\d.]+)%/g)].map(m => [rgb(m[0].replace(/\s*[\d.]+%$/, '')), parseFloat(m[1]) / 100]); let i = stops.findIndex(s => s[1] >= t); if (i <= 0) i = 1; const [c0, p0] = stops[i - 1], [c1, p1] = stops[i]; const k = (t - p0) / (p1 - p0); bg = c0.map((v, j) => v + (c1[j] - v) * k) } else bg = rgb(getComputedStyle(sheet).backgroundColor)
    const fg = rgb(getComputedStyle(e).color); const a = fg[3] / 255; const mix = fg.slice(0, 3).map((v, j) => v * a + bg[j] * (1 - a))
    const L1 = lum(mix) + 0.05, L2 = lum(bg) + 0.05
    return `"${e.textContent}" ${(Math.max(L1, L2) / Math.min(L1, L2)).toFixed(2)}`
  }).join('  ')
}))
