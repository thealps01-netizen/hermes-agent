import { act, cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { $cronJobs } from '@/store/cron'
import type { CronJob } from '@/types/cron'

import { FINISHED_HOLD_MS, PortalRoutineTicker } from './portal-routine-ticker'

const base = { enabled: true, id: 'digest', name: 'Nightly digest', next_run_at: '2099-01-01T00:00:00Z', profile: 'default' }

const state = () => window.document.querySelector('[data-slot="routine-ticker"]')?.getAttribute('data-state')

describe('PortalRoutineTicker', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    $cronJobs.set([])
  })

  it('shows a run in flight, holds its end for a moment, then the next run', () => {
    vi.useFakeTimers()
    $cronJobs.set([{ ...base, live_execution: { claimed_at: new Date().toISOString(), id: 'e1', status: 'running' } } as CronJob])
    render(
      <MemoryRouter>
        <PortalRoutineTicker />
      </MemoryRouter>
    )
    expect(state()).toBe('running')

    act(() => $cronJobs.set([{ ...base, last_status: 'ok' } as CronJob]))
    expect(state()).toBe('finished')

    act(() => {
      vi.advanceTimersByTime(FINISHED_HOLD_MS + 50)
    })
    expect(state()).toBe('next')
  })

  it('renders nothing without a routine to speak of', () => {
    render(
      <MemoryRouter>
        <PortalRoutineTicker />
      </MemoryRouter>
    )
    expect(window.document.querySelector('[data-slot="routine-ticker"]')).toBeNull()
  })
})
