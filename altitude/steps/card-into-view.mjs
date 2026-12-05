// Scroll the sidebar so the agent card named AGENT (default researcher) sits mid-list, clear of the list's edge fades.
export default async ({ page, log }) => {
  const name = process.env.AGENT || 'researcher'
  log(await page.evaluate(name => {
    const g = document.querySelector(`[data-slot="agent-group"][aria-label^="${name}"] [data-slot="agent-heading"]`)
    if (!g) return `no card ${name}`
    g.scrollIntoView({ block: 'center' })
    const b = g.getBoundingClientRect()
    return `${name} card at y ${b.top.toFixed(0)}..${b.bottom.toFixed(0)} of ${innerHeight}`
  }, name))
  await page.waitForTimeout(500)
}
