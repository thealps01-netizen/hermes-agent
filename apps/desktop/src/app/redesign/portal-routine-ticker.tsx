import { useStore } from '@nanostores/react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { jobRunInFlight } from '@/app/cron/run-control'
import { CRON_ROUTE } from '@/app/routes'
import { routineNeedsAttention, routineTitle } from '@/app/routines/routine-model'
import { useRoutinesCopy } from '@/app/routines/routines-copy'
import { refOf, selectRoutine } from '@/app/routines/routines-store'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { relativeTime } from '@/lib/time'
import { $cronJobs } from '@/store/cron'
import type { CronJob } from '@/types/cron'

/** How long a run that just ended stays on the bar as done (or failed) before the next run shows. */
export const FINISHED_HOLD_MS = 5000

export type RoutineTicker =
  | { extra: number; job: CronJob; kind: 'running'; startedMs: null | number }
  | { job: CronJob; kind: 'failed' | 'finished' }
  | { atMs: number; job: CronJob; kind: 'next' }

const parseMs = (iso?: null | string) => {
  const ms = iso ? Date.parse(iso) : Number.NaN

  return Number.isFinite(ms) ? ms : null
}

const runStartMs = (job: CronJob) => parseMs(job.live_execution?.claimed_at ?? job.latest_execution?.claimed_at)

/**
 * What the status bar says about routines right now: the oldest run in flight (and how many more),
 * else a run that ended in the last FINISHED_HOLD_MS (`finished` names those ids), else the soonest
 * next run of an enabled routine. Null when there is none of these.
 */
export function routineTicker(jobs: readonly CronJob[], nowMs: number, finished: ReadonlySet<string>): null | RoutineTicker {
  const running = jobs.filter(jobRunInFlight)

  if (running.length) {
    const sorted = [...running].sort((a, b) => (runStartMs(a) ?? nowMs) - (runStartMs(b) ?? nowMs))

    return { extra: running.length - 1, job: sorted[0], kind: 'running', startedMs: runStartMs(sorted[0]) }
  }

  const ended = jobs.find(job => finished.has(job.id))

  if (ended) {
    return { job: ended, kind: routineNeedsAttention(ended, nowMs) ? 'failed' : 'finished' }
  }

  let next: null | { atMs: number; job: CronJob } = null

  for (const job of jobs) {
    const atMs = job.enabled ? parseMs(job.next_run_at) : null

    if (atMs !== null && atMs > nowMs - 60_000 && (!next || atMs < next.atMs)) {
      next = { atMs, job }
    }
  }

  return next ? { ...next, kind: 'next' } : null
}

/** "0:42", "12:03", "1:05:03": a run's elapsed time, without units so it ticks in place. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')

  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** A clock that ticks every `everyMs` while `on`. */
function useNow(on: boolean, everyMs: number): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setNow(Date.now())

    if (!on) {
      return
    }

    const id = window.setInterval(() => setNow(Date.now()), everyMs)

    return () => window.clearInterval(id)
  }, [on, everyMs])

  return now
}

/** Ids of routines whose run ended in the last FINISHED_HOLD_MS, seen by comparing job-list snapshots. */
function useJustFinished(): ReadonlySet<string> {
  const [finished, setFinished] = useState<ReadonlySet<string>>(() => new Set())

  useEffect(() => {
    let wasRunning = new Set($cronJobs.get().filter(jobRunInFlight).map(job => job.id))
    let timer = 0

    const unbind = $cronJobs.listen(jobs => {
      const running = new Set(jobs.filter(jobRunInFlight).map(job => job.id))
      const ended = [...wasRunning].filter(id => !running.has(id) && jobs.some(job => job.id === id))
      wasRunning = running

      if (!ended.length) {
        return
      }

      setFinished(new Set(ended))
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setFinished(new Set()), FINISHED_HOLD_MS)
    })

    return () => {
      unbind()
      window.clearTimeout(timer)
    }
  }, [])

  return finished
}

/**
 * The status bar's routine readout: a run in flight with its elapsed time, a run that just ended,
 * or the next run and when. Opens that routine on the Routines page. A pink dot leads it while any
 * routine needs attention. Nothing renders while there are no routines to speak of.
 */
export function PortalRoutineTicker() {
  const jobs = useStore($cronJobs)
  const copy = useRoutinesCopy()
  const { locale } = useI18n()
  const navigate = useNavigate()
  const finished = useJustFinished()
  const anyRunning = jobs.some(jobRunInFlight)
  const now = useNow(true, anyRunning ? 1000 : 30_000)
  const ticker = routineTicker(jobs, now, finished)

  if (!ticker) {
    return null
  }

  const attention = jobs.filter(job => routineNeedsAttention(job, now)).length
  const title = routineTitle(ticker.job)

  const state =
    ticker.kind === 'running'
      ? copy.status.running
      : ticker.kind === 'finished'
        ? copy.runChips.succeeded
        : ticker.kind === 'failed'
          ? copy.runChips.failed
          : copy.nextRunLabel

  const time =
    ticker.kind === 'running'
      ? ticker.startedMs === null
        ? ''
        : formatElapsed(now - ticker.startedMs)
      : ticker.kind === 'next'
        ? relativeTime(ticker.atMs, now, locale)
        : ''

  const extra = ticker.kind === 'running' && ticker.extra > 0 ? `+${ticker.extra}` : ''
  const spoken = [state, title, time, extra, attention ? copy.railAttention(attention) : ''].filter(Boolean).join(', ')

  return (
    <Tip label={spoken}>
      <button
        aria-label={spoken}
        data-attention={attention ? '' : undefined}
        data-slot="routine-ticker"
        data-state={ticker.kind}
        onClick={() => {
          selectRoutine(refOf(ticker.job))
          void navigate(CRON_ROUTE)
        }}
        type="button"
      >
        <span aria-hidden="true" data-slot="routine-ticker-mark" />
        <span aria-hidden="true" data-slot="routine-ticker-state">
          {state}
        </span>
        <span aria-hidden="true" data-slot="routine-ticker-title">
          {title}
        </span>
        {time && (
          <span aria-hidden="true" data-slot="routine-ticker-time">
            {time}
          </span>
        )}
        {extra && (
          <span aria-hidden="true" data-slot="routine-ticker-extra">
            {extra}
          </span>
        )}
      </button>
    </Tip>
  )
}
