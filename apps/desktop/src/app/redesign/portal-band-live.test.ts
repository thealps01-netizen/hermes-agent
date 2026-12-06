import { describe, expect, it } from 'vitest'

import { makeSessionInfo } from '@/test/session-info'

import { liveSessions } from './portal-band-live'

describe('title band live status (liveSessions)', () => {
  it('groups the chats that need the user and the running ones, newest first, and leaves the rest out', () => {
    const rows = [
      makeSessionInfo({ id: 'idle', last_active: 50 }),
      makeSessionInfo({ id: 'run-old', last_active: 10 }),
      makeSessionInfo({ id: 'ask', last_active: 20 }),
      makeSessionInfo({ id: 'run-new', last_active: 40 }),
      makeSessionInfo({ id: 'delegating', last_active: 30 })
    ]

    const live = liveSessions(rows, {
      ask: 'needs-input',
      delegating: 'delegating',
      idle: 'idle',
      'run-new': 'working',
      'run-old': 'stalled'
    })

    expect(live.needsInput.map(row => row.id)).toEqual(['ask'])
    // Stalled and delegating chats are still running work.
    expect(live.working.map(row => row.id)).toEqual(['run-new', 'delegating', 'run-old'])
  })

  it('is empty when nothing is live', () => {
    expect(liveSessions([makeSessionInfo({ id: 'a' })], {})).toEqual({ needsInput: [], working: [] })
  })
})
