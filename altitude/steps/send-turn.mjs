// Send a realistic multi-step turn to the open chat through the mock's E2E_STEPS script: thinking, a
// search, interim commentary, a read and a command together, a delegation to two subagents (each with
// its own thinking and command), another command, and the answer. Commands are harmless (sleep/echo).
// SHORT=1 sends a two-step turn without subagents.
const child = (goal, secs, result) => ({
  goal,
  context: 'E2E_STEPS' + JSON.stringify([
    { think: `Planning how to ${goal.toLowerCase()} quickly.`, calls: [['terminal', { command: `sleep ${secs} && echo ${goal.split(' ')[0].toLowerCase()}-ok` }]] },
    { say: result }
  ])
})

const FULL = [
  { think: 'The owner wants both palettes side by side. Let me look at what is in the folder first, then measure contrast.', calls: [['terminal', { command: 'sleep 2 && echo palettes: night day' }]] },
  { say: 'Found the palette notes. Reading them and checking the build before I split the work.', calls: [['read_file', { path: 'README.md' }], ['terminal', { command: 'sleep 2 && echo build-ok' }]] },
  { calls: [['delegate_task', { tasks: [child('Measure contrast for both palettes', 6, 'Lowest contrast is 4.8 in Day, 5.1 in Night.'), child('Split the screenshots into shards', 9, 'Made 4 shards of 12 shots each.')] }]] },
  { calls: [['terminal', { command: 'sleep 2 && echo merged' }]] },
  { say: 'Both looks are ready side by side: Night keeps 5.1 contrast at its lowest, Day 4.8. The screenshots are split into 4 shards.' }
]
const SHORT = [
  { think: 'A quick check.', calls: [['terminal', { command: 'sleep 2 && echo ok' }]] },
  { say: 'Checked: everything is in place.' }
]

export default async ({ page, log }) => {
  const text = `Compare the two palettes E2E_STEPS${JSON.stringify(process.env.SHORT ? SHORT : FULL)}`
  // A new chat with Hermes, as steps/send.mjs does; the text goes in at once (it is long).
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'New chat with this agent: Hermes' }).first().click({ force: true })
  await page.waitForTimeout(1200)
  await page.locator('[contenteditable="true"], textarea').first().click()
  await page.keyboard.insertText(text)
  await page.keyboard.press('Enter')
  log(`sent ${process.env.SHORT ? 'short' : 'full'} turn (${text.length} chars)`)
}
