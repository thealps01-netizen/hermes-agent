// Select each agent card in turn and, once settled (AT ms, default 2600), measure every card's text.
// Writes one contrast shot per selection: <PREFIX>-<agent>.png/.json for altitude/contrast.py.
import fs from 'node:fs'
export default async ({ page, shot, log }) => {
  const agents = await page.locator('[data-slot="agent-group"]').evaluateAll(gs => gs.map(g => g.getAttribute('aria-label').split(' · ')[0]))
  for (const name of agents) {
    await page.locator(`[data-slot="agent-group"][aria-label^="${name}"] .portal-agent-chat`).first().click()
    await page.waitForTimeout(Number(process.env.AT || 2600))
    await page.mouse.move(5, 5)
    const items = await page.evaluate(() => {
      const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(srgb') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1] }
      const out = []
      for (const card of document.querySelectorAll('[data-slot="agent-heading"]')) {
        const active = card.hasAttribute('data-active-agent')
        for (const el of card.querySelectorAll('.portal-agent-name, .portal-agent-subtitle, .portal-type-seg')) {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let node
          while ((node = walker.nextNode()) && !node.textContent.trim()) {}
          if (!node) continue
          const r = document.createRange(); r.selectNodeContents(node); const b = r.getBoundingClientRect()
          if (b.width < 4) continue
          out.push({ role: `${active ? 'open ' : ''}card ${el.className.toString().split(' ')[0]}`, text: node.textContent.trim().slice(0, 24), x: b.x, y: b.y, w: b.width, h: b.height, fg: parse(getComputedStyle(node.parentElement).color), opacity: 1 })
        }
      }
      return out
    })
    const file = await shot(`${process.env.PREFIX || 'cards-c'}-${name}`)
    fs.writeFileSync(file.replace(/\.png$/, '.json'), JSON.stringify(items))
    log(`${name}: ${items.length} samples`)
  }
}
