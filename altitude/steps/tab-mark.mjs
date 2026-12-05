// Tab live mark, end to end: the settled tab's title must not move, the live tab must show the mark.
import seed from './seed-chats.mjs'

const tabInfo = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-slot="pane-tab"]')].map(tab => {
      const label = tab.querySelector('.pane-tab-content') ?? tab
      const lead = tab.querySelector('[data-slot="pane-tab-lead"]')
      const mark = tab.querySelector('[data-slot="tab-live-mark"]')
      const text = [...label.querySelectorAll('span')].find(s => s.children.length === 0 && s.textContent.trim().length > 3)
      return {
        title: (text?.textContent ?? '').trim().slice(0, 28),
        titleX: text ? Math.round(text.getBoundingClientRect().left - tab.getBoundingClientRect().left) : null,
        lead: lead ? getComputedStyle(lead).display : 'absent',
        mark: mark?.dataset.state ?? null,
        name: tab.textContent.trim().slice(0, 60),
        active: tab.dataset.active
      }
    })
  )

export default async ctx => {
  const { page, log, shot } = ctx
  // 1. A settled chat in the main tab.
  await page.locator('[data-slot="session-title"]', { hasText: 'Hermes için renk paleti' }).first().click()
  await page.waitForTimeout(1500)
  log('settled', JSON.stringify(await tabInfo(page)))
  await shot('tab-settled', { clip: { x: 340, y: 0, width: 900, height: 60 } })
  // 2. A working chat in the main tab.
  process.env.SEED = '3'
  await seed(ctx)
  await page.waitForTimeout(800)
  log('working', JSON.stringify(await tabInfo(page)))
  await shot('tab-working', { clip: { x: 340, y: 0, width: 900, height: 60 } })
  // 3. Back to the settled chat once the turn ends? Not waited here; the tab follows the store (unit-tested).
}
