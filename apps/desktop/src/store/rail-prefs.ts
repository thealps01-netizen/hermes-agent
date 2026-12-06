import type { Contribution } from '@/contrib/types'
import { persistentAtom } from '@/lib/persisted'

import { SIDEBAR_NAV_PREFS_AREA, type SidebarNavPrefsContribution } from './sidebar-nav'

/**
 * The user's own rail preference: which movable destinations (core pages and plugin pages) the rail
 * leaves out, and the order the rest go in. It is applied as the FIRST `sidebarNav.prefs`
 * contribution (applySidebarNavPrefs), so the user's order wins over a plugin's, and its hidden ids
 * join the union every contribution hides. Ids are the rail rows' own ids; an id naming a row that is
 * gone (an uninstalled plugin) is inert and comes back to life if the row returns.
 */
export interface RailUserPrefs {
  hide: string[]
  order: string[]
}

const RAIL_PREFS_STORAGE_KEY = 'hermes.desktop.railUserPrefs'

const clean = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && id !== ''))] : []

export const $railUserPrefs = persistentAtom<RailUserPrefs>(RAIL_PREFS_STORAGE_KEY, { hide: [], order: [] }, {
  decode: raw => {
    const parsed = JSON.parse(raw) as Partial<RailUserPrefs> | null

    return { hide: clean(parsed?.hide), order: clean(parsed?.order) }
  },
  encode: value => JSON.stringify(value)
})

/** The preference as a contribution, for `applySidebarNavPrefs`. */
export function railUserContribution(prefs: RailUserPrefs): Contribution {
  const data: SidebarNavPrefsContribution = { hide: prefs.hide, order: prefs.order }

  return { area: SIDEBAR_NAV_PREFS_AREA, data, id: 'user:rail', order: -1 }
}

export function setRailItemShown(id: string, shown: boolean): void {
  const prefs = $railUserPrefs.get()
  const hide = shown ? prefs.hide.filter(other => other !== id) : [...new Set([...prefs.hide, id])]

  $railUserPrefs.set({ ...prefs, hide })
}

/** Move one row up or down among `visibleIds` (the rail's movable rows as shown now) and store the
 *  whole order, so the move holds however plugins come and go. */
export function moveRailItem(visibleIds: readonly string[], id: string, step: -1 | 1): void {
  const ids = [...visibleIds]
  const from = ids.indexOf(id)
  const to = from + step

  if (from < 0 || to < 0 || to >= ids.length) {
    return
  }

  ids.splice(from, 1)
  ids.splice(to, 0, id)
  $railUserPrefs.set({ ...$railUserPrefs.get(), order: ids })
}
