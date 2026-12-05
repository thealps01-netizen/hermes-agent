// Try a display/body font pair on the running app without installing anything: load the TTFs from
// FONT_DIR into the page with the FontFace API and point the redesign's font roles at them.
// DISPLAY / BODY are family names ('' keeps the current face); FONT_DIR holds <Family>.ttf files.
// Reload the page to drop the trial.
import fs from 'node:fs'
import path from 'node:path'

export default async ({ page, log }) => {
  const dir = process.env.FONT_DIR
  const display = process.env.DISPLAY_FONT || ''
  const body = process.env.BODY_FONT || ''
  const nameCss = process.env.NAME_CSS || ''
  const faces = [display, body].filter(Boolean).map(family => ({
    family,
    data: fs.readFileSync(path.join(dir, `${family.replace(/ /g, '')}.ttf`)).toString('base64')
  }))
  const out = await page.evaluate(async ({ faces, display, body, nameCss }) => {
    for (const { family, data } of faces) {
      const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0))
      const face = new FontFace(family, bytes, { weight: '100 900' })
      await face.load()
      document.fonts.add(face)
    }
    let style = document.getElementById('font-trial')
    if (!style) { style = document.createElement('style'); style.id = 'font-trial'; document.head.append(style) }
    const vars = [
      display && `--portal-font-display: '${display}', serif;`,
      body && `--portal-font-body: '${body}', sans-serif; --dt-font-sans: '${body}', sans-serif;`
    ].filter(Boolean).join(' ')
    // The agent cards' names are where a display face shows most (over the cover); NAME_CSS styles them.
    style.textContent = `:root:not(#a):not(#b) { ${vars} }` +
      (display ? ` :root:not(#a) .portal-agent-name { font-family: var(--portal-font-display); ${nameCss} }` : '')
    await document.fonts.ready
    return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).join(', ')
  }, { faces, display, body, nameCss })
  await page.waitForTimeout(400)
  log(`loaded: ${out}`)
}
