// Screenshot the chats column's header (heading down to the first agent card) as head-<SHOT>.png and
// print what it holds: heading button, header icons, status chips, the New chat row (should be gone
// with the compact head), the Agents count and the machine row's visible text.
export default async ({ page, log }) => {
  await page.mouse.move(900, 700)
  await page.waitForTimeout(300)
  const info = await page.evaluate(() => {
    const sb = document.querySelector('.portal-sidebar')
    const head = sb.querySelector('.portal-sidebar-head')
    const card = sb.querySelector('[data-slot="gateway-group"] [data-agent-card], [data-slot="gateway-group"] [data-slot="agent-card"], .portal-agent-card')
    const machine = sb.querySelector('[data-slot="gateway-heading"]')
    const visible = el => el && el.getClientRects().length > 0
    return {
      compact: head?.hasAttribute('data-compact'),
      headButtons: [...head.querySelectorAll('button')].map(b => b.getAttribute('aria-label')),
      chips: [...sb.querySelectorAll('.portal-status-chip')].map(c => `${c.innerText}:${c.getAttribute('aria-pressed')}`),
      newChatRow: visible(sb.querySelector('.portal-new-session')),
      count: sb.querySelector('.portal-section-count')?.innerText,
      machineText: machine?.innerText.replace(/\s+/g, ' '),
      top: sb.getBoundingClientRect().top,
      left: sb.getBoundingClientRect().left,
      width: sb.getBoundingClientRect().width,
      bottom: (card ?? machine).getBoundingClientRect().bottom
    }
  })
  log(JSON.stringify({ ...info, top: undefined, left: undefined, width: undefined, bottom: undefined }))
  const name = process.env.SHOT ?? 'head'
  await page.screenshot({
    path: `.altitude-sandbox/shots/${name}.png`,
    clip: { x: info.left, y: info.top, width: info.width, height: Math.max(120, info.bottom - info.top + 70) }
  })
}
