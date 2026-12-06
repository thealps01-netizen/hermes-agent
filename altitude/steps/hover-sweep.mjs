// Hover sweep: hover every visible control in the main regions (title band, rail, sidebar, tab strip,
// chat bar, composer, status line) and measure the hover fill against the control's content.
// Measuring and flags: lib/hover-measure.mjs. hover-sweep-deep.mjs covers Settings, hidden areas and
// popups.
// Prints flagged controls (and a count); SHOT_PREFIX shoots each flagged one hovered, zoomed.
import { flagLines, measureSweep } from './lib/hover-measure.mjs'

export default async ({ page, log, shot }) => {
  // MENU=model: open the composer's model picker first and sweep its rows instead of the shell.
  const menu = process.env.MENU === 'model'
  if (menu) {
    await page.locator("[data-portal-composer] [data-testid='model-pill']").first().click()
    await page.waitForTimeout(600)
  }
  const SEL = menu
    ? "[role='menu'] :is([role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox'], [role='option'])"
    : [
    "[data-slot='portal-title-band'] :is(button, a, [role='button'], .portal-title-band-search)",
    "[data-slot='global-nav'] :is(button, a)",
    '.portal-sidebar :is(button, a, [role="button"], .portal-session-row)',
    "[data-zone-tabstrip] [role='tab']",
    '.portal-chat-bar-tools button',
    "[data-slot='composer-dock'] button",
    "[data-slot='portal-status-bar-items'] > *"
  ].join(', ')
  const { total, measured, flagged } = await measureSweep(page, { sel: SEL, shot, shotPrefix: process.env.SHOT_PREFIX })
  await page.mouse.move(2, 2)
  if (menu) await page.keyboard.press("Escape")
  for (const line of flagLines(flagged)) log(line)
  log(`hover sweep: ${total} controls, ${measured} with a hover fill and content, ${flagged.length} flagged`)
}
