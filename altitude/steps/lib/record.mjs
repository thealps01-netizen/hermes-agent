// Recording helpers for the demo video (altitude/steps/demo-record.mjs): a CDP screencast of the page
// into numbered JPEG frames with their timestamps, a caption pill and a visible pointer drawn over the
// page (screencasts carry no OS cursor), and a pointer glide so moves read on video. The overlays are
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
  await cdp.send('Page.startScreencast', { everyNthFrame: 1, format: 'jpeg', maxHeight: 990, maxWidth: 1760, quality: 92 })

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

    return { frames: frames.length, seconds: frames.length ? end - frames[0].t : 0 }
  }
}

/** Draw (or re-draw after a reload) the caption pill and the pointer, and keep the pointer on the mouse. */
export async function overlays(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-caption')) {
      return
    }

    const style = document.createElement('style')
    style.textContent = `
      #demo-caption { position: fixed; left: 50%; bottom: 128px; z-index: 2147483646; transform: translateX(-50%) translateY(6px);
        max-width: 70vw; padding: 12px 22px; border-radius: 14px; background: rgba(8, 10, 24, 0.82);
        box-shadow: 0 10px 40px -12px rgba(0, 0, 0, 0.6), inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        color: #fff; font: 600 21px/1.35 'Mona Sans', system-ui, sans-serif; letter-spacing: 0; text-align: center;
        opacity: 0; transition: opacity 280ms ease, transform 280ms ease; pointer-events: none; backdrop-filter: blur(8px); }
      #demo-caption[data-on] { opacity: 1; transform: translateX(-50%); }
      #demo-caption small { display: block; margin-top: 2px; color: rgba(255, 255, 255, 0.66); font-weight: 500; font-size: 16px; }
      #demo-pointer { position: fixed; left: 0; top: 0; z-index: 2147483647; width: 22px; height: 22px; pointer-events: none;
        transform: translate(-100px, -100px); filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.55)); transition: scale 120ms ease; }
      #demo-pointer[data-down] { scale: 0.86; }`
    document.head.append(style)
    const caption = document.createElement('div')
    caption.id = 'demo-caption'
    const pointer = document.createElement('div')
    pointer.id = 'demo-pointer'
    // A fixed arrow glyph written here, no outside input.
    pointer.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2.5 19.5 13l-7 1.2 4 7.3-2.6 1.4-4-7.4L4.6 20z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></svg>'
    document.body.append(caption, pointer)
    addEventListener('mousemove', event => { pointer.style.transform = `translate(${event.clientX - 3}px, ${event.clientY - 2}px)` }, true)
    addEventListener('mousedown', () => pointer.setAttribute('data-down', ''), true)
    addEventListener('mouseup', () => pointer.removeAttribute('data-down'), true)
  })
}

/** Show a caption (title, optional second line), or hide it with null. */
export async function caption(page, title, line = '') {
  await page.evaluate(([title, line]) => {
    const element = document.getElementById('demo-caption')

    if (!element) {
      return
    }

    if (!title) {
      element.removeAttribute('data-on')

      return
    }

    element.replaceChildren(document.createTextNode(title))

    if (line) {
      const small = document.createElement('small')
      small.textContent = line
      element.append(small)
    }

    element.setAttribute('data-on', '')
  }, [title, line])
}

/** Move the pointer to a locator's centre in visible steps; click it unless `hover`. */
export async function glide(page, locator, { hover = false, steps = 24 } = {}) {
  const box = await locator.boundingBox()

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
