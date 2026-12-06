// Seed the demo sandbox's chats from altitude/demo/scenario.json: for each `seed` entry, a new chat
// with that agent and its plain prompt (the sandbox's proxy scripts the reply). SEND=live sends the
// scenario's live prompt instead (the recorded run). Run with the demo sandbox up (DEMO=1 restart.sh).
import fs from 'node:fs'

const scenario = JSON.parse(fs.readFileSync('altitude/demo/scenario.json', 'utf8'))

async function send(page, agent, prompt) {
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: `New chat with this agent: ${agent}` }).first().click({ force: true })
  await page.waitForTimeout(1200)
  await page.locator('[contenteditable="true"], textarea').first().click()
  await page.keyboard.insertText(prompt)
  await page.keyboard.press('Enter')
}

export default async ({ page, log }) => {
  if (process.env.SEND === 'live') {
    await send(page, scenario.live.agent, scenario.live.prompt)
    log(`sent live: ${scenario.live.prompt}`)

    return
  }

  for (const { agent, prompt } of scenario.seed) {
    await send(page, agent, prompt)
    // Each scripted reply is two short steps; give it time to settle before the next chat.
    await page.waitForTimeout(9000)
    log(`seeded ${agent}: ${prompt}`)
  }

  // Leave the last chat (ops, whose command waits for approval): an Escape pressed later in that chat
  // would deny the approval, and the video shows it waiting.
  await page.getByRole('button', { name: /Draft the v0\.24 release notes/ }).first().click()
  await page.waitForTimeout(800)
}
