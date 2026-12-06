// Record one clip of the demo video into .altitude-demo/video/<CLIP>/ (see lib/record.mjs).
//   CLIP=day|slate|ink LABEL="Altitude · Day"  a short look at one appearance
//   CLIP=night                                  the tour of what is new, on Night
// Run on the staged demo sandbox (demo/reset.sh, then steps/demo-stage.mjs). A step that cannot find
// its control is logged and skipped, so one moved button does not lose the take.
import { caption, glide, overlays, screencast } from './lib/record.mjs'

const clip = process.env.CLIP || 'night'

export default async ({ page, log }) => {
  await page.setViewportSize({ height: 990, width: 1760 })
  await overlays(page)
  await page.mouse.move(1200, 700)
  const wait = ms => page.waitForTimeout(ms)
  const step = async (name, run) => {
    try {
      await run()
    } catch (error) {
      log(`skipped ${name}: ${error.message.split('\n')[0]}`)
      await page.keyboard.press('Escape').catch(() => {})
    }
  }

  // The Overview pane stays open through the video: a new chat opens without it.
  const showOverview = async () => {
    const toggle = page.locator('[data-slot="portal-side-panel-toggle"][aria-label="Show right sidebar"]')

    if (await toggle.count()) {
      await glide(page, toggle.first(), { steps: 24 })
      await wait(700)
    }
  }

  const stop = await screencast(page, clip)

  if (clip !== 'night') {
    await wait(300)
    await caption(page, process.env.LABEL || clip)
    await step('cards', () => glide(page, page.locator('[data-slot="gateway-group"] button[aria-label*="designer" i], [data-slot="gateway-group"] >> text=designer').first(), { hover: true, steps: 40 }))
    await wait(900)
    await step('routine', () => glide(page, page.locator('[data-slot="routine-peek-row"]').first(), { hover: true, steps: 50 }))
    await wait(1400)
    await caption(page, null)
    await wait(400)
    log(JSON.stringify(await stop()))

    return
  }

  await caption(page, 'Altitude · Night', 'a direction for the beta look, shaped by our feedback')
  await wait(2800)

  await step('band', async () => {
    await caption(page, 'One title band', 'back and forward, a new chat in any agent, search in the middle')
    await glide(page, page.locator('[data-slot="portal-title-band-search"]'), { hover: true, steps: 40 })
    await wait(700)
    await glide(page, page.locator('[data-slot="portal-title-band-agent"]'), { steps: 40 })
    await wait(1800)
    await page.keyboard.press('Escape')
  })

  await step('agents', async () => {
    await caption(page, 'Agents as cards', 'each one with its own chats underneath')
    await glide(page, page.getByText('researcher', { exact: true }).first(), { hover: true, steps: 40 })
    await wait(700)
    await glide(page, page.getByText('designer', { exact: true }).first(), { hover: true, steps: 30 })
    await wait(900)
  })

  await step('states', async () => {
    await caption(page, 'Chats by state', 'working, needs input, unread, in the colours the rows use')
    await glide(page, page.getByRole('button', { name: /Working/ }).first(), { hover: true, steps: 30 })
    await wait(600)
    await glide(page, page.getByRole('button', { name: /Unread/ }).first(), { hover: true, steps: 30 })
    await wait(1000)
  })

  await step('run', async () => {
    await caption(page, 'A run in one card', 'its steps, its subagents and one spinner while it works')
    await glide(page, page.getByText('Hermes', { exact: true }).first(), { hover: true, steps: 30 })
    await wait(300)
    await glide(page, page.getByRole('button', { name: 'New chat with this agent: Hermes' }).first(), { steps: 12 })
    await wait(900)
    await showOverview()
    const box = page.locator('[contenteditable="true"], textarea').first()
    await glide(page, box, { steps: 30 })
    await page.keyboard.type('Check both palettes for contrast and split the screenshots', { delay: 22 })
    await wait(300)
    await page.keyboard.press('Enter')
    await page.mouse.move(1000, 420, { steps: 30 })
    await wait(9000)
    await caption(page, 'Subagents stay in the run', 'and in the sidebar under their chat')
    await wait(9000)
  })

  await step('composer', async () => {
    await caption(page, 'The composer', 'context, model and effort in one row')
    await glide(page, page.locator('[data-slot="portal-composer-context"]'), { hover: true, steps: 40 })
    await wait(1400)
    await glide(page, page.getByRole('button', { name: /^Effort:/ }).first(), { steps: 30 })
    await wait(1800)
    await page.keyboard.press('Escape')
  })

  await step('overview', async () => {
    await caption(page, 'Overview', 'the agent, its routines and what the chat made')
    await showOverview()
    await glide(page, page.locator('[data-slot="routine-peek-row"]').first(), { hover: true, steps: 40 })
    await wait(2200)
  })

  await step('rail', async () => {
    await caption(page, 'A rail you can arrange')
    await glide(page, page.locator('[data-slot="rail-customize-group"] button').first(), { steps: 40 })
    await wait(2200)
    await page.keyboard.press('Escape')
  })

  await caption(page, 'Altitude', 'not a finished theme: a direction, open to your feedback')
  await page.mouse.move(1500, 760, { steps: 30 })
  await wait(3200)
  await caption(page, null)
  await wait(500)
  log(JSON.stringify(await stop()))
}
