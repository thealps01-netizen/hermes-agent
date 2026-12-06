import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'

import { formatElapsed } from '@/app/redesign/portal-routine-ticker'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { displayModelName } from '@/lib/model-status-label'
import type { SessionSubagentRow } from '@/store/session-subagent-rows'

const isLive = (row: SessionSubagentRow) => row.status === 'running' || row.status === 'queued'
const isFailed = (row: SessionSubagentRow) => row.status === 'failed' || row.status === 'interrupted'

/** A clock that ticks each second while `on`. */
function useSecondClock(on: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!on) {
      return
    }

    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)

    return () => window.clearInterval(id)
  }, [on])

  return now
}

/** Open while any subagent runs and closed once all have ended, unless the user chose otherwise
 *  since the last such change. */
function useDisclosure(live: boolean): [boolean, () => void] {
  const [chosen, setChosen] = useState<boolean | null>(null)

  useEffect(() => setChosen(null), [live])

  const open = chosen ?? live

  return [open, () => setChosen(!open)]
}

interface SessionSubagentListProps {
  /** Opens a subagent's own chat (a watch tab beside the current chat). */
  onOpen: (row: SessionSubagentRow) => void
  rows: readonly SessionSubagentRow[]
}

/**
 * A chat's subagents under its sidebar row, like sub-chats: a disclosure line ("2 subagents
 * running"), then each subagent with its task, the tool it runs, and its time. Open while any of
 * them runs, closed when all have ended; a subagent that reported its own chat opens it.
 */
export function SessionSubagentList({ onOpen, rows }: SessionSubagentListProps) {
  const { t } = useI18n()
  const liveCount = rows.filter(isLive).length
  const [open, toggle] = useDisclosure(liveCount > 0)
  const now = useSecondClock(open && liveCount > 0)
  const copy = t.assistant.tool

  if (!rows.length) {
    return null
  }

  const label = liveCount ? t.sidebar.row.popoverDelegatingAdvanced(liveCount) : t.shell.statusbar.subagents(rows.length)

  return (
    <div data-live={liveCount ? '' : undefined} data-open={open ? '' : undefined} data-slot="session-subagents">
      <button aria-expanded={open} data-slot="session-subagents-toggle" onClick={toggle} type="button">
        <ChevronDown aria-hidden data-slot="session-subagents-chevron" />
        <span>{label}</span>
      </button>
      {open && (
        <ul aria-label={label} data-slot="session-subagents-list">
          {rows.map(row => {
            const live = isLive(row)
            const failed = isFailed(row)
            const status = live ? copy.statusRunning : failed ? copy.statusError : copy.statusDone

            const time = live
              ? formatElapsed(now - row.startedAt)
              : failed
                ? copy.statusError
                : row.durationSeconds
                  ? formatElapsed(row.durationSeconds * 1000)
                  : ''

            const model = row.model ? displayModelName(row.model) : ''

            return (
              <li data-slot="session-subagent" data-status={live ? 'live' : failed ? 'failed' : 'done'} key={row.id}>
                <Tip label={model ? `${row.goal} · ${model}` : row.goal}>
                  <button
                    aria-label={[row.goal, model, status, live ? time : ''].filter(Boolean).join(', ')}
                    data-slot="session-subagent-open"
                    disabled={!row.sessionId}
                    onClick={() => onOpen(row)}
                    type="button"
                  >
                    <span aria-hidden data-slot="session-subagent-node" />
                    <span data-slot="session-subagent-goal">{row.goal}</span>
                    {row.currentTool && (
                      <span aria-hidden data-slot="session-subagent-tool">
                        {row.currentTool}
                      </span>
                    )}
                    {time && (
                      <span aria-hidden data-slot="session-subagent-time">
                        {time}
                      </span>
                    )}
                  </button>
                </Tip>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
