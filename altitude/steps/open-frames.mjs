// Film the connecting screen once: from the app's start, shoot the window every ~150ms while the
// connecting cover is up (open-NN.png) and log what the cover holds (its text, and any mark above it).
export default async ({ page, log, shot }) => {
  for (let n = 0; n < 40; n++) {
    const state = await page.evaluate(() => {
      const cover = [...document.querySelectorAll('[data-glass-opaque]')].find(e => String(e.className).includes('z-(--z-connecting)'))
      if (!cover) return null
      return `opacity=${getComputedStyle(cover).opacity} text="${cover.innerText.trim().slice(0, 30)}" marks=${cover.querySelectorAll('[data-slot*="mark"], svg, img').length}`
    })
    if (!state) return log(n ? `cover gone after ${n} frames` : 'no connecting cover on screen')
    if (n % 3 === 0) log(`#${n} ${state}`)
    await shot(`open-${String(n).padStart(2, '0')}`)
    await page.waitForTimeout(150)
  }
}
