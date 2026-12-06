// Recording helpers for the demo video (altitude/steps/demo-record.mjs): a CDP screencast of the page
// into numbered JPEG frames with their timestamps (no screen or GPU capture: the page's own frames),
// a visible pointer and the window's caption buttons drawn over the page (a screencast carries neither
// the OS cursor nor the native minimise/maximise/close), a caption timeline drawn later below the window,
// and a pointer glide so moves read on video. The overlays are
// the video's, not the app's: fixed, pointer-events none, removed with the page on reload.
import fs from 'node:fs'
import path from 'node:path'

export const VIDEO_DIR = '.altitude-demo/video'

/** Start a screencast into VIDEO_DIR/<name>; returns stop(), which writes the frames and an ffmpeg
 *  concat list (each frame held until the next one, the last until stop). */
export async function screencast(page, name) {
  const dir = path.join(VIDEO_DIR, name)
  fs.rmSync(dir, { force: true, recursive: true })
  fs.mkdirSync(dir, { recursive: true })
  const cdp = await page.context().newCDPSession(page)
  const frames = []

  cdp.on('Page.screencastFrame', async frame => {
    frames.push({ data: frame.data, t: frame.metadata.timestamp ?? Date.now() / 1000 })
    await cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { everyNthFrame: 1, format: 'jpeg', maxHeight: 900, maxWidth: 1600, quality: 92 })

  return async () => {
    const end = Date.now() / 1000
    await cdp.send('Page.stopScreencast')
    await cdp.detach()
    const lines = []

    frames.forEach((frame, index) => {
      const file = `f${String(index).padStart(5, '0')}.jpg`
      fs.writeFileSync(path.join(dir, file), Buffer.from(frame.data, 'base64'))
      const next = frames[index + 1]?.t ?? end
      lines.push(`file '${file}'`, `duration ${Math.max(0.001, next - frame.t).toFixed(3)}`)
    })

    // The concat demuxer takes the last file's duration only when the file is listed once more.
    if (frames.length) {
      lines.push(`file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'`)
    }

    fs.writeFileSync(path.join(dir, 'frames.txt'), `${lines.join('\n')}\n`)
    const t0 = frames[0]?.t ?? end
    const shown = captions.map((entry, index) => ({ end: (captions[index + 1]?.t ?? end) - t0, line: entry.line, start: entry.t - t0, title: entry.title }))
    fs.writeFileSync(path.join(dir, 'captions.json'), `${JSON.stringify(shown.filter(entry => entry.title && entry.end > entry.start), null, 2)}\n`)
    captions.length = 0

    return { frames: frames.length, seconds: frames.length ? end - frames[0].t : 0 }
  }
}

/** Draw (or re-draw after a reload) the pointer and the window's caption buttons, and keep the pointer on the mouse. */
export async function overlays(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-pointer')) {
      return
    }

    const style = document.createElement('style')
    style.textContent = `
      #demo-pointer { position: fixed; left: 0; top: 0; z-index: 2147483647; width: 22px; height: 22px; pointer-events: none;
        transform: translate(-100px, -100px); filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.55)); transition: scale 120ms ease; }
      #demo-pointer[data-down] { scale: 0.86; }`
    document.head.append(style)
    const pointer = document.createElement('div')
    pointer.id = 'demo-pointer'
    // A fixed arrow glyph written here, no outside input.
    pointer.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2.5 19.5 13l-7 1.2 4 7.3-2.6 1.4-4-7.4L4.6 20z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></svg>'
    // The window's caption buttons, where Windows draws them: the strip the band keeps clear for them
    // (--window-controls-right, the native buttons' own width, set by the app; it does not change with
    // the recording's viewport, where the title bar area rect would), in the band's own ink.
    const reserved = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--window-controls-right'))
    const controlsWidth = reserved > 0 ? reserved : 138
    const area = navigator.windowControlsOverlay?.visible ? navigator.windowControlsOverlay.getTitlebarAreaRect() : null
    const controlsHeight = area?.height || 36
    const band = document.querySelector('[data-slot="portal-title-band"]')
    const ink = band ? getComputedStyle(band).color : 'currentColor'
    const controls = document.createElement('div')
    controls.id = 'demo-window-controls'
    controls.style.cssText = `position:fixed;top:0;right:0;z-index:2147483645;display:flex;width:${controlsWidth}px;height:${controlsHeight}px;pointer-events:none;color:${ink}`
    // Fixed glyphs written here, no outside input: minimise, maximise, close at Windows 11's 10px.
    for (const glyph of ['<path d="M0 5h10"/>', '<rect x="0.5" y="0.5" width="9" height="9" rx="1.5"/>', '<path d="M0 0l10 10M10 0 0 10"/>']) {
      const cell = document.createElement('div')
      cell.style.cssText = 'flex:1;display:grid;place-items:center'
      cell.innerHTML = `<svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1">${glyph}</svg>`
      controls.append(cell)
    }

    document.body.append(pointer, controls)
    addEventListener('mousemove', event => { pointer.style.transform = `translate(${event.clientX - 3}px, ${event.clientY - 2}px)` }, true)
    addEventListener('mousedown', () => pointer.setAttribute('data-down', ''), true)
    addEventListener('mouseup', () => pointer.removeAttribute('data-down'), true)
  })
}

// The captions shown during the clip, with their wall-clock start; screencast's stop() writes them
// (relative to the first frame) to captions.json, and altitude/demo/captions.mjs draws them below the
// window, on the backdrop, so they never cover the app.
const captions = []

/** Show a caption (title, optional second line) from now on, or end the current one with null. */
export async function caption(page, title, line = '') {
  captions.push({ line, t: Date.now() / 1000, title: title || '' })
}

/** Move the pointer to a locator's centre in visible steps; click it unless `hover`. */
export async function glide(page, locator, { hover = false, steps = 24 } = {}) {
  // A control that is not there fails in 4s, not Playwright's 30s, so a skipped step costs little video.
  const box = await locator.boundingBox({ timeout: 4000 })

  if (!box) {
    throw new Error(`glide: no box for ${locator}`)
  }

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps })

  if (!hover) {
    await page.waitForTimeout(120)
    await page.mouse.down()
    await page.waitForTimeout(70)
    await page.mouse.up()
  }
}
