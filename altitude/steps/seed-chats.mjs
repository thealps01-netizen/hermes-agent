// Seed sandbox chats that show every sidebar state, using the mock server's triggers:
//   plain message → a finished chat; E2E_TASK_PANEL_RESUME_TRIGGER → a 60 s working turn (runs `sleep 60`
//   in the sandbox); E2E_BLOCKING_CLARIFY_TRIGGER → a turn waiting on the user (needs input);
//   E2E_APPROVAL_COMMAND_TRIGGER → a turn waiting on a command approval (leave it unanswered: approving
//   would run the mock's `rm -rf /tmp/hermes-e2e-approval-probe`).
// SEED=quick only starts the two live turns again (they expire after a minute); SEED=<n> sends chat n only.
const CHATS = [
  { agent: 'Hermes', text: 'Hermes için renk paleti' },
  { agent: 'emh', text: 'agent-station' },
  { agent: 'researcher', text: 'Omnigraph ile ikinci beyin E2E_BLOCKING_CLARIFY_TRIGGER', live: true },
  { agent: 'Hermes', text: "Last Phalanx'ı kaliteli hale getir E2E_TASK_PANEL_RESUME_TRIGGER", live: true },
  { agent: 'Hermes', text: 'Geçici klasörü temizle E2E_APPROVAL_COMMAND_TRIGGER' }
]

const composerText = page =>
  page.evaluate(() => (document.querySelector('[contenteditable="true"], textarea')?.textContent ?? '').trim())

export default async ({ page, log }) => {
  const mode = process.env.SEED ?? 'all'
  for (const [i, chat] of CHATS.entries()) {
    if (mode === 'quick' && !chat.live) continue
    if (/^\d+$/.test(mode) && Number(mode) !== i) continue
    if ((await composerText(page)).length === 0) {
      await page.getByRole('button', { name: `New chat with this agent: ${chat.agent}`, exact: false }).first().click({ force: true })
      await page.waitForTimeout(1200)
      await page.locator('[contenteditable="true"], textarea').first().click()
      await page.keyboard.type(chat.text, { delay: 8 })
      await page.waitForTimeout(500)
    }
    // Enter can be swallowed by an open suggestion menu: close it and retry until the composer empties.
    for (let attempt = 0; attempt < 3 && (await composerText(page)).length > 0; attempt++) {
      await page.locator('[contenteditable="true"], textarea').first().click()
      await page.keyboard.press('Escape')
      await page.keyboard.press('Enter')
      await page.waitForTimeout(1500)
    }
    log(`${(await composerText(page)).length === 0 ? 'sent' : 'NOT SENT'} → ${chat.agent}: ${chat.text}`)
    await page.waitForTimeout(chat.live ? 3000 : 1500)
  }
}
