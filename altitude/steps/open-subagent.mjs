// Click the subagent row whose task contains GOAL, then report the tabs, the focused tab, whether a
// composer shows, and the transcript's first lines. SHOT names a full screenshot afterwards.
export default async ({ page, log, shot }) => {
  const goal = process.env.GOAL || 'Split the tests'
  // The session.resume frames the click sends, and the answers' running/message counts.
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  const frames = []
  cdp.on('Network.webSocketFrameSent', e => { if (e.response.payloadData.includes('session.resume')) frames.push('sent ' + e.response.payloadData.slice(0, 260)) })
  cdp.on('Network.webSocketFrameReceived', e => { const d = e.response.payloadData; if (d.includes('"resumed"')) { try { const r = JSON.parse(d).result; frames.push(`got running=${r?.running} status=${r?.status} messages=${r?.messages?.length} omitted=${r?.messages_omitted}`) } catch { frames.push('got ' + d.slice(0, 120)) } } })
  await page.locator('[data-slot="session-subagent-open"]').filter({ hasText: goal }).first().click()
  await page.waitForTimeout(2500)
  log(frames.join(' || ') || 'no resume frames')
  log(await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('[role="tab"]')].map(t => `${t.getAttribute('aria-selected') === 'true' ? '*' : ' '}${t.textContent.trim().slice(0, 36)}`)
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])') || document
    const composer = [...document.querySelectorAll('[contenteditable="true"]')].filter(e => e.getBoundingClientRect().width > 0).length
    const text = (document.querySelector('[data-slot="aui_thread-viewport"], .aui-thread-viewport')?.innerText || '').split('\n').filter(Boolean).slice(0, 6).join(' | ')
    return `tabs: ${tabs.join(' , ')}\nvisible composers: ${composer}\ntranscript: ${text.slice(0, 300)}`
  }))
  if (process.env.SHOT) await shot(process.env.SHOT)
}
