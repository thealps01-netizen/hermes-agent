import { describe, expect, it } from 'vitest'

import type { CronJob } from '@/types/cron'

import { formatElapsed, routineTicker } from './portal-routine-ticker'

const NOW = Date.parse('2026-12-05T20:00:00Z')

const job = (id: string, extra: Partial<CronJob> = {}): CronJob =>
  ({ enabled: true, id, name: id, profile: 'default', ...extra }) as CronJob

describe('routineTicker', () => {
  it('leads with the oldest run in flight and counts the rest', () => {
    const jobs = [
      job('late', { live_execution: { claimed_at: '2026-12-05T19:59:30Z', id: 'e2', status: 'running' } }),
      job('early', { live_execution: { claimed_at: '2026-12-05T19:58:00Z', id: 'e1', status: 'running' } }),
      job('idle', { next_run_at: '2026-12-05T21:00:00Z' })
    ]

    expect(routineTicker(jobs, NOW, new Set())).toMatchObject({
      extra: 1,
      job: { id: 'early' },
      kind: 'running',
      startedMs: Date.parse('2026-12-05T19:58:00Z')
    })
  })

  it('shows a run that just ended, done or failed, before the next run', () => {
    const jobs = [
      job('ok', { last_status: 'ok', next_run_at: '2026-12-05T20:30:00Z' }),
      job('bad', { failure_streak: 2, last_error: 'boom', last_status: 'error' })
    ]

    expect(routineTicker(jobs, NOW, new Set(['ok']))).toMatchObject({ job: { id: 'ok' }, kind: 'finished' })
    expect(routineTicker(jobs, NOW, new Set(['bad']))).toMatchObject({ job: { id: 'bad' }, kind: 'failed' })
  })

  it('otherwise names the soonest next run of an enabled routine, and nothing without one', () => {
    const jobs = [
      job('later', { next_run_at: '2026-12-06T08:00:00Z' }),
      job('paused', { enabled: false, next_run_at: '2026-12-05T20:05:00Z' }),
      job('soon', { next_run_at: '2026-12-05T20:10:00Z' })
    ]

    expect(routineTicker(jobs, NOW, new Set())).toMatchObject({ job: { id: 'soon' }, kind: 'next' })
    expect(routineTicker([job('paused', { enabled: false })], NOW, new Set())).toBeNull()
    expect(routineTicker([], NOW, new Set())).toBeNull()
  })
})

describe('formatElapsed', () => {
  it('ticks in minutes and seconds, adding hours only past one', () => {
    expect(formatElapsed(42_000)).toBe('0:42')
    expect(formatElapsed(723_000)).toBe('12:03')
    expect(formatElapsed(3_903_000)).toBe('1:05:03')
    expect(formatElapsed(-5)).toBe('0:00')
  })
})
