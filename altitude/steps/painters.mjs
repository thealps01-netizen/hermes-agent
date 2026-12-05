// For each probe point, list the first ancestors that paint a background (colour, image or shadow).
export default async ({ page, log }) => {
  const points = JSON.parse(process.env.POINTS || '{"rail":[50,300],"sheet":[370,800],"agentcard":[300,346],"stage":[1100,250],"composer":[1000,648],"tabband":[1100,30],"tab":[620,30],"status":[1500,1062],"welcome":[900,400]}')
  const out = await page.evaluate(points => {
    const describe = el => {
      const cls = (el.getAttribute('class') || '').split(/\s+/).filter(c => c && !c.includes('[') && !c.includes(':')).slice(0, 4).join('.')
      const data = [...el.attributes].filter(a => a.name.startsWith('data-slot') || a.name === 'data-portal-surface' || a.name === 'data-zone-page' || a.name === 'data-panel').map(a => `[${a.name}=${a.value}]`).join('')
      return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${data}`
    }
    const res = {}
    for (const [k, [x, y]] of Object.entries(points)) {
      let el = document.elementFromPoint(x, y)
      const chain = []
      while (el && chain.length < 4) {
        const s = getComputedStyle(el)
        const painted = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || s.boxShadow !== 'none'
        if (painted) chain.push(`${describe(el)} bg=${s.backgroundColor} img=${s.backgroundImage.slice(0, 40)} sh=${s.boxShadow.slice(0, 50)} r=${s.borderRadius}`)
        el = el.parentElement
      }
      res[k] = chain
    }
    return res
  }, points)
  for (const [k, v] of Object.entries(out)) log(`## ${k}\n  ${v.join('\n  ')}`)
}
