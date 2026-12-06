// Which element paints the tab strip's background (the first ancestor of the strip, itself included,
// with a non-transparent background), and the matching background of the pane body below it.
export default async ({ page, log }) => {
  log(await page.evaluate(() => {
    const strip = document.querySelector('[data-zone-tabstrip]')
    const painted = e => { for (; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none') return e } return null }
    const desc = e => e ? `${e.tagName}[${e.dataset.slot || ''}${e.hasAttribute('data-panel-header') ? ' panel-header' : ''}${e.hasAttribute('data-tree-group') ? ' tree-group' : ''}] .${String(e.className).slice(0, 60)} bg=${getComputedStyle(e).backgroundColor} img=${getComputedStyle(e).backgroundImage.slice(0, 50)}` : 'none'
    const header = strip.closest('[data-panel-header]')
    const body = header?.nextElementSibling
    return `strip painted by: ${desc(painted(strip))}\nheader: ${desc(header)}\nbody: ${desc(body)} painted by: ${desc(painted(body))}`
  }))
}
