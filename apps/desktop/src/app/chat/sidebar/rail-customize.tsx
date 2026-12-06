import { useStore } from '@nanostores/react'
import { type ComponentType, useEffect, useState } from 'react'

import { useRailMenuCollisionPadding } from '@/app/redesign/portal-status-menu'
import { Codicon } from '@/components/ui/codicon'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { $railUserPrefs, moveRailItem, setRailItemShown } from '@/store/rail-prefs'
import { NEVER_HIDDEN_NAV_IDS } from '@/store/sidebar-nav'

export interface RailCustomizeItem {
  id: string
  label: string
  icon: ComponentType<{ className?: string }>
}

interface RailCustomizeProps {
  /** Every movable destination the rail could show, core pages and plugin pages. */
  candidates: readonly RailCustomizeItem[]
  /** The ids the rail shows now, in its order. */
  shownIds: readonly string[]
  collapsed: boolean
  onOpenMarket: () => void
  /** Bumped by a rail page's "Customize rail…" to open the panel. */
  openRequest: number
}

/**
 * The rail's "+" and its panel (`--portal-rail-customize`): the pages on the rail, which move up and down
 * or leave it, and the installed ones that are off it, which come back with Add. The choice is the
 * user's own preference (store/rail-prefs.ts); no plugin is turned off. A page a plugin hides stays
 * hidden; the Market page never leaves, as it is the way to a plugin's own off-switch.
 */
export function RailCustomize({ candidates, collapsed, onOpenMarket, openRequest, shownIds }: RailCustomizeProps) {
  const { t } = useI18n()
  const r = t.sidebar.rail
  const prefs = useStore($railUserPrefs)
  const [open, setOpen] = useState(false)
  const collisionPadding = useRailMenuCollisionPadding()

  useEffect(() => {
    if (openRequest > 0) {
      setOpen(true)
    }
  }, [openRequest])
  const byId = new Map(candidates.map(item => [item.id, item]))
  const shown = shownIds.flatMap(id => byId.get(id) ?? [])
  const off = candidates.filter(item => prefs.hide.includes(item.id) && !shownIds.includes(item.id))

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <Tip disabled={!collapsed} label={r.customize} placement="left-rail">
        <PopoverTrigger asChild>
          <button aria-label={r.customize} className="portal-nav-row portal-rail-customize" data-slot="rail-customize" type="button">
            <span aria-hidden className="portal-nav-row-icon">
              <Codicon name="add" />
            </span>
            <span className="portal-nav-row-label">{r.customize}</span>
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent
        align="end"
        className="portal-rail-popover portal-rail-panel"
        collisionPadding={collisionPadding}
        side="right"
        sideOffset={0}
        variant="menu"
      >
        <h3 className="portal-rail-panel-title">{r.customize}</h3>
        <p className="portal-rail-panel-hint">{r.hint}</p>
        <h4 className="portal-rail-panel-head">{r.onRail}</h4>
        <ul className="portal-rail-panel-list">
          {shown.map((item, index) => (
            <li className="portal-rail-panel-row" key={item.id}>
              <span aria-hidden className="portal-rail-panel-icon">
                <item.icon />
              </span>
              <span className="portal-rail-panel-name">{item.label}</span>
              <button
                aria-label={r.moveUp(item.label)}
                className="portal-rail-panel-act"
                disabled={index === 0}
                onClick={() => moveRailItem(shownIds, item.id, -1)}
                type="button"
              >
                <Codicon aria-hidden name="arrow-up" />
              </button>
              <button
                aria-label={r.moveDown(item.label)}
                className="portal-rail-panel-act"
                disabled={index === shown.length - 1}
                onClick={() => moveRailItem(shownIds, item.id, 1)}
                type="button"
              >
                <Codicon aria-hidden name="arrow-down" />
              </button>
              {NEVER_HIDDEN_NAV_IDS.has(item.id) ? (
                <Tip label={r.always}>
                  <span aria-label={r.always} className="portal-rail-panel-lock" role="img">
                    <Codicon aria-hidden name="lock" />
                  </span>
                </Tip>
              ) : (
                <button
                  aria-label={`${r.remove}: ${item.label}`}
                  className="portal-rail-panel-act"
                  data-danger=""
                  onClick={() => setRailItemShown(item.id, false)}
                  type="button"
                >
                  <Codicon aria-hidden name="remove" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {off.length > 0 && (
          <>
            <h4 className="portal-rail-panel-head">{r.offRail}</h4>
            <ul className="portal-rail-panel-list">
              {off.map(item => (
                <li className="portal-rail-panel-row" key={item.id}>
                  <span aria-hidden className="portal-rail-panel-icon">
                    <item.icon />
                  </span>
                  <span className="portal-rail-panel-name">{item.label}</span>
                  <button
                    aria-label={`${r.add}: ${item.label}`}
                    className="portal-rail-panel-add"
                    onClick={() => setRailItemShown(item.id, true)}
                    type="button"
                  >
                    <Codicon aria-hidden name="add" />
                    {r.add}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <button
          className="portal-rail-panel-market"
          onClick={() => {
            setOpen(false)
            onOpenMarket()
          }}
          type="button"
        >
          <Codicon aria-hidden name="extensions" />
          {r.market}
        </button>
      </PopoverContent>
    </Popover>
  )
}
