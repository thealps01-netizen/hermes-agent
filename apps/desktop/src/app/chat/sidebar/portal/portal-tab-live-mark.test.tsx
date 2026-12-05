import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createClientSessionState } from '@/lib/chat-runtime'
import { $sessions } from '@/store/session'
import type { SessionDotState } from '@/store/session-dot-state'
import { clearAllSessionStates, publishSessionState } from '@/store/session-states'
import { makeCwdSession } from '@/test/session-info'

import { PortalTabLiveMark, tabShowsLiveMark } from './portal-live-mark'

beforeEach(() => {
  clearAllSessionStates()
  $sessions.set([makeCwdSession('/repo', { id: 'tab-chat', title: 'Tab chat' })])
})

afterEach(() => {
  cleanup()
  clearAllSessionStates()
  $sessions.set([])
})

describe('Portal chat tab live mark', () => {
  it('marks a tab only while its chat is live or unread', () => {
    const expected: Record<SessionDotState, boolean> = {
      background: true,
      delegating: true,
      draft: false,
      idle: false,
      'needs-input': true,
      stalled: true,
      unread: true,
      working: true
    }

    for (const [state, shows] of Object.entries(expected)) {
      expect([state, tabShowsLiveMark(state as SessionDotState)]).toEqual([state, shows])
    }
  })

  it('renders nothing for a settled chat or a draft, so the tab stays bare', () => {
    expect(render(<PortalTabLiveMark storedSessionId="tab-chat" />).container.innerHTML).toBe('')
    expect(render(<PortalTabLiveMark storedSessionId={null} />).container.innerHTML).toBe('')
  })

  it('follows the chat from working to needs-input to settled, with the state in the tab name', () => {
    const { container } = render(<PortalTabLiveMark storedSessionId="tab-chat" />)
    const mark = () => container.querySelector<HTMLElement>('[data-slot="tab-live-mark"]')

    act(() => publishSessionState('rt-tab-chat', { ...createClientSessionState('tab-chat'), busy: true }))
    expect(mark()?.dataset.state).toBe('working')
    expect(mark()?.querySelector('[data-glyph="spinner"]')?.getAttribute('aria-hidden')).toBe('true')
    expect(mark()?.querySelector('.sr-only')?.textContent).toBeTruthy()

    act(() =>
      publishSessionState('rt-tab-chat', { ...createClientSessionState('tab-chat'), busy: true, needsInput: true })
    )
    expect(mark()?.dataset.state).toBe('needs-input')
    expect(mark()?.querySelector('[data-glyph="dot"]')).not.toBeNull()

    act(() => clearAllSessionStates())
    expect(container.innerHTML).toBe('')
  })
})
