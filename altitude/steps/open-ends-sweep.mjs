// Run the open-ended-box check (open-ends.mjs) on every screen a user reaches from the rail: the chat
// (rail open and collapsed), each rail page, every Settings menu page, and the Ctrl+K palette.
// Prints one line per screen: "clean" or the hits. PREFIX names the shots of the hits.
import check from './open-ends.mjs'

export default async ({ page, log, shot }) => {
  const prefix = process.env.PREFIX || 'sweep'
  let hitsTotal = 0
  const run = async label => {
    await page.mouse.move(5, 5)
    await page.waitForTimeout(250)
    const lines = []
    let n = 0
    await check({ page, log: (...a) => lines.push(a.join(' ')), shot: (name, opts) => shot(`${prefix}-${label.replace(/\W+/g, '_')}-${n++}`, opts) })
    const hits = lines.filter(l => !/no open-ended/.test(l))
    hitsTotal += hits.length
    log(`${label.padEnd(28)} ${hits.length ? hits.join('\n' + ' '.repeat(29)) : 'clean'}`)
  }
  const rail = name => page.locator('[data-slot="global-nav"]').getByRole('button', { name, exact: true }).or(page.locator('[data-slot="global-nav"]').getByRole('link', { name, exact: true })).first()

  await page.keyboard.press('Escape')
  await rail('Chats').click()
  await page.waitForTimeout(1200)
  await run('chat, rail open')
  await page.locator('[data-slot="global-nav-badge"]').click()
  await page.waitForTimeout(700)
  await run('chat, rail collapsed')
  await page.locator('[data-slot="global-nav-badge"]').click()
  await page.waitForTimeout(700)

  for (const name of ['Agents', 'Connections', 'Hermes Market', 'Library', 'Routines']) {
    await rail(name).click()
    await page.waitForTimeout(1600)
    await run(name)
  }

  await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
  await page.waitForTimeout(500)
  await run('Settings menu')
  const names = (await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').allTextContents()).map(s => s.trim()).filter(Boolean)
  await page.keyboard.press('Escape')
  for (const name of names) {
    if (/search/i.test(name)) continue
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
    await page.waitForTimeout(400)
    await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').filter({ hasText: name }).first().click()
    await page.waitForTimeout(1500)
    await run(`Settings: ${name}`)
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)

  await rail('Chats').click()
  await page.waitForTimeout(1000)
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(700)
  await run('Ctrl+K palette')
  await page.keyboard.press('Escape')
  log(`screens done; open-ended boxes: ${hitsTotal}`)
}
