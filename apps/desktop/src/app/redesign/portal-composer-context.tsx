import { compactNumber } from '@hermes/shared'
import { useStore } from '@nanostores/react'
import { useState } from 'react'
import { createPortal } from 'react-dom'

import { STATUSBAR_WAITING, type StatusbarItem } from '@/app/shell/statusbar-controls'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useI18n } from '@/i18n'
import { $composerStatusHosts, pickComposerStatusHost } from '@/store/composer-status-host'
import { $focusedSessionIsTile, $focusedStoredSessionId } from '@/store/session-focus'
import { $themeComposerStatus } from '@/store/theme-switches'

/** The chat readouts that move from the status bar into the composer (`--portal-composer-status`):
 *  the context meter is the pill; the rest are rows in its popover, under the context breakdown. */
export const COMPOSER_CONTEXT_ID = 'context-usage'
export const COMPOSER_CONTEXT_ROWS: readonly string[] = ['cache-hit-rate', 'tokens-per-second', 'session-timer']
/** Everything the composer carries with the theme's switch on, the approval mode included (its own
 *  pill in the tool row); the system corner leaves these out. */
export const COMPOSER_CARRIED_IDS: ReadonlySet<string> = new Set([
  COMPOSER_CONTEXT_ID,
  ...COMPOSER_CONTEXT_ROWS,
  'approval-mode'
])

/** A popover row from a status item: a timer is a name with a live value (label + detail); a readout
 *  is a value (label) named by its toggle. Nothing while it waits for its first value. */
export function contextRow(item: StatusbarItem): null | { name: React.ReactNode; value: React.ReactNode } {
  if (item.hidden || item.label === STATUSBAR_WAITING || item.label === undefined) {
    return null
  }

  return item.detail ? { name: item.label, value: item.detail } : { name: item.toggleLabel ?? item.title, value: item.label }
}

/**
 * The composer's Context pill, rendered by the status surface (which owns the session's usage) and
 * portalled into the slot of the focused chat's composer. The pill is the word, a fill bar and the
 * tokens in use, with no percent, so it is never read as a plan limit. Its popover is Hermes' context
 * panel (breakdown and compaction) and, under it, the cache hit rate, speed and chat timer.
 */
export function PortalComposerContext({ items }: { items: readonly StatusbarItem[] }) {
  const { t } = useI18n()
  const on = useStore($themeComposerStatus)
  const hosts = useStore($composerStatusHosts)
  const focused = useStore($focusedStoredSessionId)
  const focusedIsTile = useStore($focusedSessionIsTile)
  const [open, setOpen] = useState(false)
  const host = on ? pickComposerStatusHost(hosts, focusedIsTile, focused) : null
  const context = items.find(item => item.id === COMPOSER_CONTEXT_ID)

  if (!host || !context || context.hidden) {
    return null
  }

  const meter = context.meter
  const rows = COMPOSER_CONTEXT_ROWS.flatMap(id => {
    const item = items.find(candidate => candidate.id === id)
    const row = item && contextRow(item)

    return row ? [{ id, ...row }] : []
  })

  const panel = typeof context.menuContent === 'function' ? context.menuContent(() => setOpen(false)) : context.menuContent
  const word = t.shell.statusbar.composerContext
  const used = meter ? `${meter.estimated ? '~' : ''}${compactNumber(meter.used)}` : ''

  return createPortal(
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button
          aria-label={`${t.shell.statusbar.contextUsage}${used ? `: ${used}` : ''}`}
          className="portal-composer-context"
          data-slot="portal-composer-context"
          type="button"
        >
          <span>{word}</span>
          {meter && (
            <>
              <span aria-hidden className="portal-composer-context-bar">
                <span style={{ inlineSize: `${meter.percent}%` }} />
              </span>
              <span className="portal-composer-context-used">{used}</span>
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="portal-composer-context-panel" side="top" sideOffset={10} variant="menu">
        {panel}
        {rows.length > 0 && (
          <ul className="portal-composer-context-rows">
            {rows.map(row => (
              <li key={row.id}>
                <span>{row.name}</span>
                <span className="portal-composer-context-value">{row.value}</span>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>,
    host
  )
}
