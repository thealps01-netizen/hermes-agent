import { afterEach, describe, expect, it } from 'vitest'

import type { Contribution } from '@/contrib/types'

import { $railUserPrefs, moveRailItem, railUserContribution, setRailItemShown } from './rail-prefs'
import { applySidebarNavPrefs, SIDEBAR_NAV_PREFS_AREA } from './sidebar-nav'

const rows = ['connections', 'capabilities', 'artifacts', 'cron', 'notes:page', 'station:page'].map(id => ({ id }))
const ids = (items: readonly { id: string }[]) => items.map(item => item.id)

const plugin = (data: object): Contribution => ({ area: SIDEBAR_NAV_PREFS_AREA, data, id: 'p', order: 0 })

afterEach(() => $railUserPrefs.set({ hide: [], order: [] }))

describe('the user rail preference', () => {
  it('hides and shows a row, and never hides the Market (the way to a plugin off-switch)', () => {
    setRailItemShown('notes:page', false)
    setRailItemShown('capabilities', false)

    const shown = ids(applySidebarNavPrefs(rows, [railUserContribution($railUserPrefs.get())]))

    expect(shown).not.toContain('notes:page')
    expect(shown).toContain('capabilities')

    setRailItemShown('notes:page', true)
    expect(ids(applySidebarNavPrefs(rows, [railUserContribution($railUserPrefs.get())]))).toContain('notes:page')
  })

  it("moves a row among the shown ones, and the user's order wins over a plugin's", () => {
    const visible = ids(rows)

    moveRailItem(visible, 'station:page', -1)
    expect($railUserPrefs.get().order).toEqual(['connections', 'capabilities', 'artifacts', 'cron', 'station:page', 'notes:page'])

    const merged = applySidebarNavPrefs(rows, [
      railUserContribution($railUserPrefs.get()),
      plugin({ order: ['notes:page', 'cron'] })
    ])

    expect(ids(merged)).toEqual(['connections', 'capabilities', 'artifacts', 'cron', 'station:page', 'notes:page'])
  })

  it('does nothing for a move off either end', () => {
    moveRailItem(ids(rows), 'connections', -1)
    moveRailItem(ids(rows), 'station:page', 1)

    expect($railUserPrefs.get().order).toEqual([])
  })

  it('keeps a row a plugin hides hidden whatever the user shows', () => {
    setRailItemShown('notes:page', true)

    const merged = applySidebarNavPrefs(rows, [railUserContribution($railUserPrefs.get()), plugin({ hide: ['notes:page'] })])

    expect(ids(merged)).not.toContain('notes:page')
  })
})
