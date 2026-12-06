import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { SessionSubagentRow } from '@/store/session-subagent-rows'

import { SessionSubagentList } from './session-subagent-list'

const row = (id: string, extra: Partial<SessionSubagentRow> = {}): SessionSubagentRow => ({
  goal: `Task ${id}`,
  id,
  startedAt: Date.now(),
  status: 'running',
  ...extra
})

const group = () => window.document.querySelector('[data-slot="session-subagents"]')
const items = () => window.document.querySelectorAll('[data-slot="session-subagent"]')

describe('SessionSubagentList', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('opens while a subagent runs and closes on its own once all have ended', () => {
    const { rerender } = render(<SessionSubagentList onOpen={vi.fn()} rows={[row('a'), row('b', { status: 'completed' })]} />)

    expect(group()?.hasAttribute('data-open')).toBe(true)
    expect(items()).toHaveLength(2)

    rerender(<SessionSubagentList onOpen={vi.fn()} rows={[row('a', { status: 'completed' }), row('b', { status: 'completed' })]} />)

    expect(group()?.hasAttribute('data-open')).toBe(false)
    expect(items()).toHaveLength(0)
  })

  it('lets the user open an ended group and close a running one', () => {
    const { rerender } = render(<SessionSubagentList onOpen={vi.fn()} rows={[row('a', { status: 'completed' })]} />)
    const toggle = () => screen.getByRole('button', { expanded: Boolean(group()?.hasAttribute('data-open')) })

    fireEvent.click(toggle())
    expect(items()).toHaveLength(1)

    rerender(<SessionSubagentList onOpen={vi.fn()} rows={[row('a')]} />)
    expect(items()).toHaveLength(1)

    fireEvent.click(toggle())
    expect(items()).toHaveLength(0)
  })

  it('ticks a running subagent’s time and shows the tool it runs', () => {
    vi.useFakeTimers()
    // The clock ticks only while the window is viewed (useViewedInterval).
    vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    render(<SessionSubagentList onOpen={vi.fn()} rows={[row('a', { currentTool: 'terminal', startedAt: Date.now() })]} />)

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    const line = items()[0]!
    expect(line.querySelector('[data-slot="session-subagent-tool"]')?.textContent).toBe('terminal')
    expect(line.querySelector('[data-slot="session-subagent-time"]')?.textContent).toBe('0:03')
  })

  it('opens a subagent that reported its own chat, and offers nothing for one that did not', () => {
    const onOpen = vi.fn()
    render(<SessionSubagentList onOpen={onOpen} rows={[row('a', { sessionId: 'child-a' }), row('b')]} />)
    const [withChat, without] = [...window.document.querySelectorAll<HTMLButtonElement>('[data-slot="session-subagent-open"]')]

    fireEvent.click(withChat!)
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'a', sessionId: 'child-a' }))
    expect(without!.disabled).toBe(true)
  })
})
