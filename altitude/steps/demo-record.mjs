// Record one clip of the demo video into .altitude-demo/video/<CLIP>/ (see lib/record.mjs).
//   CLIP=day|slate|ink LABEL="Altitude · Day"  a short look at one appearance
//   CLIP=night                                  the tour of what is new, on Night
// Run on the staged demo sandbox (demo/reset.sh, steps/demo-stage.mjs); record.sh does all of it. A step that cannot find its control is logged and skipped, so one moved button
// does not lose the take.
import { caption, glide, overlays, screencast } from './lib/record.mjs'

const clip = process.env.CLIP || 'night'

export default async ({ page, log }) => {
  // The window's size in the video: 1600x900, set on the 1920x1080 frame by record.sh.
  await page.setViewportSize({ height: 900, width: 1600 })
  await overlays(page)
  await page.mouse.move(1200, 640)
  const wait = ms => page.waitForTimeout(ms)
  const escape = () => page.keyboard.press('Escape')
  // Hermes brings its usage-stats card back after a while; decline it before each step.
  const declineStats = async () => {
    const decline = page.getByRole('button', { exact: true, name: 'No thanks' })

    if (await decline.count()) {
      await decline.first().click().catch(() => {})
      await wait(300)
    }
  }

  const step = async (name, run) => {
    try {
      await declineStats()
      await run()
    } catch (error) {
      log(`skipped ${name}: ${error.message.split('\n')[0]}`)
      await escape().catch(() => {})
    }
  }

  const hover = (locator, steps = 30) => glide(page, locator, { hover: true, steps })
  const click = (locator, steps = 30) => glide(page, locator, { steps })
  const button = name => page.getByRole('button', { name }).first()
  const row = title => page.locator('[data-slot="row-button"]', { hasText: title }).first()

  // The Overview pane stays open through the video: a new chat opens without it.
  const showOverview = async () => {
    const toggle = page.locator('[data-slot="portal-side-panel-toggle"][aria-label="Show right sidebar"]')

    if (await toggle.count()) {
      await click(toggle.first(), 20)
      await wait(700)
    }
  }

  const stop = await screencast(page, clip)

  if (clip !== 'night') {
    await wait(300)
    await caption(page, process.env.LABEL || clip)
    await step('cards', () => hover(page.getByText('designer', { exact: true }).first(), 40))
    await wait(900)
    await step('routine', () => hover(page.locator('[data-slot="routine-peek-row"]').first(), 50))
    await wait(1400)
    await caption(page, null)
    await wait(500)
    log(JSON.stringify(await stop()))

    return
  }

  await caption(page, 'Altitude · Night', 'a direction for the beta look, shaped by our feedback')
  await wait(2800)

  // 1. The rail.
  await step('rail fold', async () => {
    await caption(page, 'A rail that opens from the wing', 'and the title band above it stays still')
    const wing = page.locator('[data-slot="global-nav-badge"]')
    await click(wing, 30)
    await wait(1300)
    await hover(button('Routines'), 25)
    await wait(500)
    await click(wing, 25)
    await wait(1100)
  })

  await step('rail customise', async () => {
    await caption(page, 'You pick the pages in the rail', 'thin-line icons, menus without arrows')
    await click(button('Customize rail'), 35)
    await wait(2400)
    await escape()
  })

  await step('system corner', async () => {
    await caption(page, 'System status at the rail\'s foot')
    await click(button('System status'), 20)
    await wait(2200)
    await escape()
  })

  await step('machine panel', async () => {
    await caption(page, 'This device, one click from its panel', 'reconnect, logs, restart')
    await click(button('This device status: Connected'), 35)
    await wait(2200)
    await escape()
  })

  // 2. The title band.
  await step('band', async () => {
    await caption(page, 'One title band', 'back and forward, a new chat in any agent, search in the middle')
    await hover(button('Back'), 35)
    await wait(400)
    await click(page.locator('[data-slot="portal-title-band-agent"]'), 20)
    await wait(1900)
    await escape()
    await hover(page.locator('[data-slot="portal-title-band-search"]'), 35)
    await wait(800)
  })

  // 3. The chats column.
  await step('agents', async () => {
    await caption(page, 'Agents as cards', 'the open one in full colour, the others in grey dusk')
    await hover(page.getByText('researcher', { exact: true }).first(), 40)
    await wait(700)
    await hover(page.getByText('ops', { exact: true }).first(), 25)
    await wait(800)
  })

  await step('states', async () => {
    await caption(page, 'Chats by state', 'working, needs input, unread, in the colours the rows use')
    await hover(button(/Working/), 30)
    await wait(500)
    await hover(button(/Needs input/), 20)
    await wait(500)
    await hover(button(/Unread/), 20)
    await wait(800)
  })

  // 4. Tabs.
  await step('tabs', async () => {
    await caption(page, 'Tabs', 'the selection glides to the tab you pick')
    await hover(row('Why does the Windows CI job'), 35)
    await wait(300)
    await click(button(/^Chat actions: Why does the Windows CI job/), 15)
    await wait(900)
    await click(page.getByRole('menuitem', { name: /Open in new tab/ }).first(), 20)
    // Let the new tab's chat load before the selection glides between the tabs.
    await wait(2600)
    await showOverview()
    const tabs = page.locator('[data-slot="pane-tab"]')
    await click(tabs.first(), 30)
    await wait(900)
    await click(tabs.nth(1), 25)
    await wait(900)
  })

  // 5. A live run.
  await step('run', async () => {
    await caption(page, 'A run in one card', 'its steps on one lane, one spinner while it works')
    await hover(page.getByText('Hermes', { exact: true }).first(), 30)
    await wait(250)
    await click(button('New chat with this agent: Hermes'), 12)
    await wait(350)
    await showOverview()
    await click(page.locator('[contenteditable="true"], textarea').first(), 30)
    await page.keyboard.type('Check both palettes for contrast and split the screenshots', { delay: 22 })
    await wait(300)
    await page.keyboard.press('Enter')
    await page.mouse.move(980, 420, { steps: 30 })
    await wait(5500)
    await caption(page, 'Subagents fork off on a lane of their own', 'each with its own steps and time')
    await wait(1400)
    // The ops chat's approval keeps one chat waiting, so the band's live list is there to open.
    await step('band live', async () => {
      await caption(page, 'What is running or waiting, from the band')
      await click(page.locator('[data-slot="portal-band-live"]').first(), 35)
      await wait(2000)
      await escape()
    })
    await page.mouse.move(980, 420, { steps: 30 })
    await wait(6000)
  })

  await step('fold', async () => {
    await caption(page, 'Done, it folds to one line', 'open it again to see every step')
    const head = page.locator('[data-slot="turn-trace-head"], [data-slot="turn-trace-toggle"]').first()
    await click(head, 30)
    await wait(2200)
    await click(head, 10)
    await wait(900)
  })

  // 6. The composer.
  await step('composer', async () => {
    await caption(page, 'The composer in two storeys', 'the field, then context, model and effort')
    await hover(page.locator('[data-slot="portal-composer-context"]'), 40)
    await wait(1300)
    await click(button(/^Effort:/), 30)
    await wait(1800)
    await escape()
    await click(button(/^Model/), 25)
    await wait(1800)
    await escape()
  })

  // 7. Overview, while a Hermes chat (whose routines it lists) is open: a routine opens as a peek and
  // runs from it (the demo's Nightly digest takes about 10 s; altitude/demo/setup.sh).
  const routine = page.locator('[data-slot="routine-peek-row"]', { hasText: 'Nightly digest' }).first()
  await step('overview', async () => {
    await caption(page, 'Overview', 'a routine opens as a peek, the chat stays')
    await showOverview()
    await click(routine, 40)
    await wait(1800)
    await caption(page, 'Run a routine from its peek', 'its row shows it running')
    await click(button('Run now'), 25)
    await wait(700)
    await escape()
    await hover(routine, 20)
    await wait(1800)
  })

  // 8. An approval. No Escape while its chat is open: Escape there denies it. The routine started above
  // finishes meanwhile (about 10 s) and its notification pops up over this chat.
  await step('approval', async () => {
    await caption(page, 'An approval waits in its chat', 'and the chat is marked as needing input')
    await click(row('Clean up the old staging builds'), 40)
    await wait(4200)
  })

  // 9. The routine's result: its pop-up, then the notifications panel.
  await step('notifications', async () => {
    await caption(page, 'When a routine finishes, it says so', 'a pop-up, then the notifications, one click from its result')
    await wait(1800)
    await click(button('Notifications'), 35)
    await wait(2600)
    await escape()
  })

  // 10. An agent's page.
  await step('agent page', async () => {
    await click(button('Agents'), 40)
    await wait(1200)
    await click(page.locator('[data-slot="portal-card"] button', { hasText: 'researcher' }).first(), 30)
    await wait(600)
    await caption(page, 'An agent\'s page, with its cover')
    await wait(2600)
  })

  await caption(page, 'Altitude', 'not a finished theme: a direction, open to your feedback')
  await page.mouse.move(1300, 700, { steps: 30 })
  await wait(3400)
  await caption(page, null)
  await wait(500)
  log(JSON.stringify(await stop()))
}
