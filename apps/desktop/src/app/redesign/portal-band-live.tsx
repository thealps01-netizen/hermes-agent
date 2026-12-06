import { useStore } from '@nanostores/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import { sessionRoute } from '@/app/routes'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { SessionInfo } from '@/hermes'
import { useI18n } from '@/i18n'
import { sessionTitle } from '@/lib/chat-runtime'
import { $profiles, profileLabel } from '@/store/profile'
import { $sessions } from '@/store/session'
import { $sessionDotStateById, type SessionDotState, sessionStatusBucket } from '@/store/session-dot-state'

export interface LiveSessions {
  needsInput: SessionInfo[]
  working: SessionInfo[]
}

/** Every chat that needs the user or is running, across all agents, newest first in each group. */
export function liveSessions(
  sessions: readonly SessionInfo[],
  dotStates: Readonly<Record<string, SessionDotState>>
): LiveSessions {
  const out: LiveSessions = { needsInput: [], working: [] }
  const recent = (a: SessionInfo, b: SessionInfo) =>
    (b.last_active ?? b.started_at ?? 0) - (a.last_active ?? a.started_at ?? 0)

  for (const session of sessions) {
    const bucket = sessionStatusBucket(dotStates[session.id])

    if (bucket === 'needs-input') {
      out.needsInput.push(session)
    } else if (bucket === 'working') {
      out.working.push(session)
    }
  }

  out.needsInput.sort(recent)
  out.working.sort(recent)

  return out
}

/**
 * The title band's live status: how many chats are running and how many wait on the user, across every
 * agent, and a list of them that opens any one. Nothing shows while nothing is live.
 */
export function PortalBandLive() {
  const { t } = useI18n()
  const f = t.sidebar.filter
  const navigate = useNavigate()
  const sessions = useStore($sessions)
  const dotStates = useStore($sessionDotStateById)
  const profiles = useStore($profiles)
  const [open, setOpen] = useState(false)
  const live = liveSessions(sessions, dotStates)

  if (!live.needsInput.length && !live.working.length) {
    return null
  }

  const spoken = [
    live.working.length ? t.profiles.status.working(live.working.length) : '',
    live.needsInput.length ? t.profiles.status.needsInput(live.needsInput.length) : ''
  ]
    .filter(Boolean)
    .join(', ')

  const agentOf = (session: SessionInfo) => {
    const name = session.profile?.trim() || 'default'

    return profileLabel(profiles.find(profile => profile.name === name) ?? { name })
  }

  const row = (session: SessionInfo, state: 'needs-input' | 'working') => (
    <button
      className="portal-band-live-row"
      data-state={state}
      key={session.id}
      onClick={() => {
        setOpen(false)
        void navigate(sessionRoute(session.id))
      }}
      type="button"
    >
      <span aria-hidden className="portal-band-live-mark" />
      <span className="portal-band-live-text">
        <span className="portal-band-live-title">{sessionTitle(session)}</span>
        <span className="portal-band-live-agent">{agentOf(session)}</span>
      </span>
    </button>
  )

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button aria-label={spoken} className="portal-band-live" data-slot="portal-band-live" type="button">
          {live.working.length > 0 && (
            <span className="portal-band-live-count" data-state="working">
              <span aria-hidden className="portal-band-live-mark" />
              {live.working.length} {f.working}
            </span>
          )}
          {live.needsInput.length > 0 && (
            <span className="portal-band-live-count" data-state="needs-input">
              <span aria-hidden className="portal-band-live-mark" />
              {live.needsInput.length} {f.needsInput}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="portal-band-live-list" sideOffset={8} variant="menu">
        {live.needsInput.length > 0 && (
          <section aria-label={f.needsInput}>
            <h4 className="portal-band-live-head">{f.needsInput}</h4>
            {live.needsInput.map(session => row(session, 'needs-input'))}
          </section>
        )}
        {live.working.length > 0 && (
          <section aria-label={f.working}>
            <h4 className="portal-band-live-head">{f.working}</h4>
            {live.working.map(session => row(session, 'working'))}
          </section>
        )}
      </PopoverContent>
    </Popover>
  )
}
