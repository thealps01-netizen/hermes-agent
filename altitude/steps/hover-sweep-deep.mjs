// Deep hover sweep: the hover check of hover-sweep.mjs (measuring and flags: lib/hover-measure.mjs) run
// where the shell sweep does not reach. SCOPE picks the areas, comma-separated (default all):
//   (hidden and popups open the chat sidebar first if it is hidden, from the rail's Chats, and hide it
//   again at the end)
//   hidden    the shell with its folded parts open: every closed
//             disclosure in the sidebar and the thread (Show more, Search chats, the turn trace and the
//             Thought and tool rows inside it), controls swept with scrolling; afterwards everything
//             the sweep opened is folded back and the sidebar hidden again if it was.
//   popups    every menu or dialog the shell opens from a trigger (aria-haspopup), one of each kind
//             (eight "Chat actions" menus are one kind); its rows swept, then closed with Escape.
//   settings  every page of the rail's Settings menu: its closed disclosures and <details> opened, all its controls
//             swept with scrolling (below the fold and inside scrolled lists), then each popup its
//             triggers open (menus, selects, dialogs) swept too.
// Only hovers, opens and closes; it never presses a row. Prints flagged controls with their area and
// one summary line per area (a trigger that opened nothing is listed as not swept), then the total.
// ONLY=<regex> limits popups to the kinds it matches; PAGES=<regex> limits the Settings pages. SHOT_PREFIX shoots each flagged control hovered.
import { flagLines, measureSweep } from './lib/hover-measure.mjs'

const ITEMS =
  ":is(button, a[href], [role^='menuitem'], [role='option'], [role='tab'], [role='switch'], [role='checkbox'], [role='radio'], [role='button'], [role='combobox'], summary, [class*='hover:bg-'])"
// The last entry: rows whose hover fill is their own (Tailwind hover:bg-*) while the buttons inside
// stay bare, such as the Keyboard Shortcuts rows; without it their fill is never measured.
const POPUP_ROOTS = "[data-radix-popper-content-wrapper] > *, [role='dialog'], [role='menu'], [role='listbox']"
const POPUP_TRIGGER = ":is([aria-haspopup]:not([aria-haspopup='false']), [role='combobox'])"
const SHELL = [
  "[data-slot='portal-title-band']",
  "[data-slot='global-nav']",
  '.portal-sidebar',
  '[data-zone-tabstrip]',
  '.portal-chat-bar-tools',
  "[data-slot='composer-dock']",
  "[data-slot='portal-status-bar-items']"
]
const DISCLOSURE = "[aria-expanded='false']:not([aria-haspopup]):not([role='combobox'])"

export default async ({ page, log, shot }) => {
  const scopes = (process.env.SCOPE || 'hidden,popups,settings').split(',')
  const shotPrefix = process.env.SHOT_PREFIX
  const summary = []
  let all = 0

  const report = (area, res) => {
    for (const line of flagLines(res.flagged, `${area} `)) log(line)
    summary.push(`${area}: ${res.total} controls, ${res.measured} measured, ${res.flagged.length} flagged`)
    all += res.flagged.length
  }

  const sweep = (sel, area) =>
    measureSweep(page, { sel, scroll: true, max: 400, shot, shotPrefix: shotPrefix && `${shotPrefix}-${area.replace(/\W+/g, '-')}` })

  // Visible matches of a selector, tagged for re-finding: returns their tags and labels.
  const tag = (sel, attr) =>
    page.evaluate(
      ([sel, attr]) =>
        [...document.querySelectorAll(sel)]
          .filter(e => e.getClientRects().length && !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden')
          .map((e, i) => {
            e.setAttribute(attr, String(i))
            return { i, label: (e.getAttribute('aria-label') || e.textContent.trim()).replace(/\s+/g, ' ').slice(0, 40) }
          }),
      [sel, attr]
    )
  const untag = attr => page.evaluate(attr => document.querySelectorAll(`[${attr}]`).forEach(e => e.removeAttribute(attr)), attr)

  // Open the closed disclosures inside `roots`, and the ones that appear inside those (three passes).
  // What was open before is marked, so closeDisclosures folds back only what the sweep opened.
  const openDisclosures = async roots => {
    await page.evaluate(sel => document.querySelectorAll(sel).forEach(e => e.setAttribute('data-sweep-was-open', '')), roots.map(r => `${r} [aria-expanded='true']:not([aria-haspopup])`).join(', '))
    const opened = []
    for (let pass = 0; pass < 3; pass++) {
      const found = await tag(roots.map(r => `${r} ${DISCLOSURE}:not([data-sweep-tried])`).join(', '), 'data-sweep-disclosure')
      for (const { i, label } of found) {
        const el = page.locator(`[data-sweep-disclosure="${i}"]`)
        await el.evaluate(e => e.setAttribute('data-sweep-tried', '')).catch(() => {})
        await el.click({ timeout: 3000 }).catch(() => {})
        await page.waitForTimeout(250)
        opened.push(label)
      }
      await untag('data-sweep-disclosure')
      // Closed <details> sections (Settings groups them so) carry no aria-expanded: open them too.
      const details = await page.evaluate(sel => [...document.querySelectorAll(sel)].filter(d => d.getClientRects().length).map(d => {
        d.setAttribute('data-sweep-details', '')
        d.open = true
        return (d.querySelector('summary')?.textContent ?? 'details').trim().replace(/\s+/g, ' ').slice(0, 40)
      }), roots.map(r => `${r} details:not([open]):not([data-sweep-details])`).join(', '))
      opened.push(...details)
      if (details.length) await page.waitForTimeout(300)
      if (!found.length && !details.length) break
    }
    return opened
  }
  const closeDisclosures = async roots => {
    for (let pass = 0; pass < 3; pass++) {
      const open = await tag(roots.map(r => `${r} [aria-expanded='true']:not([aria-haspopup]):not([data-sweep-was-open])`).join(', '), 'data-sweep-close')
      if (!open.length) break
      for (const { i } of [...open].reverse()) {
        const el = page.locator(`[data-sweep-close="${i}"]`)
        // Folding one can fold another (Show less folds Show more's list): re-read before each click.
        if ((await el.getAttribute('aria-expanded', { timeout: 1000 }).catch(() => null)) !== 'true') continue
        await el.click({ timeout: 3000 }).catch(() => {})
        await page.waitForTimeout(150)
      }
      await untag('data-sweep-close')
    }
    await page.evaluate(() => document.querySelectorAll('[data-sweep-details]').forEach(d => { d.open = false; d.removeAttribute('data-sweep-details') }))
    await page.evaluate(() => document.querySelectorAll('[data-sweep-was-open], [data-sweep-tried]').forEach(e => { e.removeAttribute('data-sweep-was-open'); e.removeAttribute('data-sweep-tried') }))
  }

  // Each popup the triggers inside `roots` open, one per kind; sweeps its rows.
  const sweepPopups = async (roots, area) => {
    const triggers = await tag(roots.map(r => `${r} ${POPUP_TRIGGER}`).join(', '), 'data-sweep-trigger')
    const kinds = new Set()
    const only = process.env.ONLY && new RegExp(process.env.ONLY, 'i')
    for (const { i, label } of triggers) {
      const kind = label.split(':')[0].trim() || `#${i}`
      if (kinds.has(kind) || (only && !only.test(kind))) continue
      kinds.add(kind)
      await page.evaluate(sel => document.querySelectorAll(sel).forEach(e => e.setAttribute('data-sweep-before', '')), POPUP_ROOTS)
      const trigger = page.locator(`[data-sweep-trigger="${i}"]`)
      if (!(await trigger.count())) continue
      await trigger.scrollIntoViewIfNeeded().catch(() => {})
      // A trigger that shows only while its row is hovered (a chat row's actions) is reached through
      // the row: hover its parent first, then press it.
      await trigger.locator('xpath=..').hover({ timeout: 2000 }).catch(() => {})
      await trigger.click({ timeout: 3000, force: true }).catch(() => {})
      await page.waitForTimeout(600)
      const findOpened = () => page.evaluate(sel => {
        const fresh = [...document.querySelectorAll(sel)].filter(e => !e.hasAttribute('data-sweep-before') && e.getClientRects().length)
        const outer = fresh.filter(e => !fresh.some(o => o !== e && o.contains(e)))
        outer.forEach(e => e.setAttribute('data-sweep-root', ''))
        return outer.length
      }, POPUP_ROOTS)
      let opened = await findOpened()
      // A typed combobox (a font picker's input) opens its list on the arrow key, not the click.
      if (!opened) {
        await page.keyboard.press('ArrowDown')
        await page.waitForTimeout(500)
        opened = await findOpened()
      }
      if (opened) report(`${area} ▸ ${kind}`, await sweep(`[data-sweep-root] ${ITEMS}`, `${area} ${kind}`))
      else summary.push(`${area} ▸ ${kind}: opened nothing (not swept)`)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(350)
      await page.evaluate(() =>
        document.querySelectorAll('[data-sweep-root], [data-sweep-before]').forEach(e => {
          e.removeAttribute('data-sweep-root')
          e.removeAttribute('data-sweep-before')
        })
      )
    }
    await untag('data-sweep-trigger')
  }

  // The chat sidebar opens from the rail's Chats button (aria-expanded), not the tab strip's toggle.
  // Hidden areas and popups both need it showing (its rows hold menus); it is hidden again at the end.
  const chatsNav = page.locator('[data-slot="global-nav"]').getByRole('button', { name: 'Chats', exact: true }).first()
  const sidebarWasHidden = await page.evaluate(() => !(document.querySelector('.portal-sidebar')?.getBoundingClientRect().width > 0))
  if (sidebarWasHidden && (scopes.includes('hidden') || scopes.includes('popups'))) {
    await chatsNav.click()
    await page.waitForTimeout(1200)
  }

  if (scopes.includes('hidden')) {
    const roots = ['.portal-sidebar', '[data-slot="thread"]']
    const opened = await openDisclosures(roots)
    log(`hidden: opened ${opened.length} disclosures${sidebarWasHidden ? ' and the sidebar' : ''}: ${opened.join(' | ')}`)
    report('hidden', await sweep([...SHELL, roots[1]].map(r => `${r} ${ITEMS}`).join(', '), 'hidden'))
    await closeDisclosures(roots)
  }

  if (scopes.includes('popups')) await sweepPopups(SHELL, 'popup')
  if (sidebarWasHidden && (scopes.includes('hidden') || scopes.includes('popups'))) await chatsNav.click().catch(() => {})

  if (scopes.includes('settings')) {
    const openMenu = async () => {
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
      await page.waitForTimeout(500)
    }
    await openMenu()
    const names = (await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').allTextContents())
      .map(s => s.trim())
      .filter(s => s && !/search|documentation/i.test(s) && (!process.env.PAGES || new RegExp(process.env.PAGES, 'i').test(s)))
    await page.keyboard.press('Escape')
    for (const name of names) {
      await openMenu()
      await page.locator('[data-slot="portal-settings-menu"] [role="menuitem"]').filter({ hasText: name }).first().click()
      await page.waitForTimeout(1600)
      // Most items open a Settings page; some (Agent settings) open their own page or a dialog instead,
      // which is swept as it is.
      const root = await page.evaluate(() => {
        if (document.querySelector("[data-slot='settings-content']")) return "[data-slot='settings-content']"
        const dialog = [...document.querySelectorAll("[role='dialog']")].find(d => d.getClientRects().length)
        if (dialog) return "[role='dialog']"
        if (document.querySelector('[data-overlay-surface][data-page-surface]')) return '[data-overlay-surface][data-page-surface]'
        return null
      })
      if (!root) {
        log(`settings ${name}: opened no page or dialog (not swept)`)
        summary.push(`settings ${name}: opened no page or dialog (not swept)`)
        continue
      }
      const opened = await openDisclosures([root])
      if (opened.length) log(`settings ${name}: opened ${opened.join(' | ')}`)
      report(`settings ${name}`, await sweep(`${root} ${ITEMS}`, `settings ${name}`))
      await sweepPopups([root], `settings ${name}`)
      await closeDisclosures([root])
    }
    await page.keyboard.press('Escape')
  }

  await page.mouse.move(2, 2)
  for (const line of summary) log(line)
  log(`deep hover sweep: ${summary.length} areas, ${all} flagged`)
}
