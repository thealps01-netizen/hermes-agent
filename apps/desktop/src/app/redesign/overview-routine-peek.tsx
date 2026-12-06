import { useState } from 'react'

import { jobRunInFlight } from '@/app/cron/run-control'
import { useDeliveryLabel } from '@/app/routines/routine-detail'
import { routineStatus, routineTitle } from '@/app/routines/routine-model'
import { capitalized, describeSchedule, formatMoment } from '@/app/routines/routine-schedule'
import { useRoutinesCopy } from '@/app/routines/routines-copy'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import type { CronJob } from '@/hermes'
import { useI18n } from '@/i18n'

/** The four states a routine row shows as its dot. */
export type RoutineDotState = 'attention' | 'paused' | 'running' | 'scheduled'

/** A routine's dot: a live run, a problem (failed, not delivered, overdue), resting, or scheduled. */
export function routineDotState(job: CronJob, nowMs = Date.now()): RoutineDotState {
  const status = routineStatus(job, jobRunInFlight(job), nowMs)

  if (status === 'running') {
    return 'running'
  }

  if (status === 'failed' || status === 'delivery' || status === 'overdue') {
    return 'attention'
  }

  return status === 'on' ? 'scheduled' : 'paused'
}

/** "in 4h" / "in 2d": how soon a run is, in the largest whole unit; '' for a past or bad stamp. */
export function untilWords(at: null | string | undefined, locale: string, nowMs = Date.now()): string {
  const ms = Date.parse(at ?? '') - nowMs

  if (!Number.isFinite(ms) || ms < 0) {
    return ''
  }

  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'narrow' })
  const minutes = Math.round(ms / 60_000)

  if (minutes < 60) {
    return format.format(Math.max(1, minutes), 'minute')
  }

  const hours = Math.floor(minutes / 60)

  return hours < 24 ? format.format(hours, 'hour') : format.format(Math.floor(hours / 24), 'day')
}

interface RoutinePeekRowProps {
  job: CronJob
  /** A pause, resume or run for this routine is on its way. */
  busy: boolean
  onOpenPage: () => void
  onRunNow: () => void
  onToggle: () => void
}

/**
 * One routine in the Overview pane, with the theme's peeks on: its state dot, its name and when it
 * runs next. A click opens its details beside the row — how often and when it runs, its last run and
 * any error, the model and where results go — with the switch, Run now and a way to the Routines page.
 */
export function RoutinePeekRow({ busy, job, onOpenPage, onRunNow, onToggle }: RoutinePeekRowProps) {
  const { locale, t } = useI18n()
  const copy = useRoutinesCopy()
  const deliveryLabel = useDeliveryLabel()
  const [open, setOpen] = useState(false)
  const title = routineTitle(job)
  const state = routineDotState(job)
  const status = routineStatus(job, state === 'running')
  const paused = state === 'paused'
  const words = { copy, dayName: (day: string) => t.cron.days[day] ?? day, locale }
  const moment = (at: string) => capitalized(formatMoment(at, locale), locale)
  const soon = untilWords(job.next_run_at, locale)

  const when =
    state === 'running'
      ? copy.status.running
      : paused
        ? copy.status[status]
        : soon || (state === 'attention' ? copy.status[status] : '')

  const error = job.last_error || job.latest_execution?.error || job.last_delivery_error

  const facts: [string, string][] = [
    [copy.frequency, describeSchedule(job.schedule, words, job.next_run_at)],
    [
      copy.nextRunLabel,
      paused ? copy.status.paused : job.next_run_at ? moment(job.next_run_at) : copy.notScheduled
    ],
    [copy.lastRan, job.last_run_at ? moment(job.last_run_at) : copy.notRunYet],
    [copy.model, job.model || copy.modelDefault],
    [copy.sendResultsTo, deliveryLabel(job)]
  ]

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button className="portal-overview-row" data-routine-state={state} data-slot="routine-peek-row" type="button">
          <span aria-hidden className="portal-routine-dot" data-state={state}>
            {state === 'running' && (
              <>
                <i />
                <i />
                <i />
              </>
            )}
          </span>
          <span className="portal-overview-row-main">{title}</span>
          {when && <span className="portal-routine-when">{when}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={title}
        className="portal-routine-peek"
        collisionPadding={12}
        role="dialog"
        side="left"
        variant="menu"
        sideOffset={14}
      >
        <header className="portal-routine-peek-head">
          <span aria-hidden className="portal-routine-dot" data-state={state}>
            {state === 'running' && (
              <>
                <i />
                <i />
                <i />
              </>
            )}
          </span>
          <div className="portal-routine-peek-title">
            <strong>{title}</strong>
            <span>{copy.status[status]}</span>
          </div>
          <Switch
            aria-label={`${paused ? 'Enable' : 'Disable'} ${title}`}
            checked={!paused}
            className="portal-overview-switch"
            disabled={busy}
            onCheckedChange={onToggle}
            size="xs"
          />
        </header>
        <dl className="portal-routine-peek-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {state === 'attention' && error && <p className="portal-routine-peek-error">{error}</p>}
        <footer className="portal-routine-peek-foot">
          <Button disabled={busy || state === 'running'} onClick={onRunNow} size="sm" variant="secondary">
            {copy.actions.runNow}
          </Button>
          <Button
            className="portal-routine-peek-open"
            onClick={() => {
              setOpen(false)
              onOpenPage()
            }}
            size="sm"
            variant="ghost"
          >
            {copy.openRoutines}
            <span aria-hidden>›</span>
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  )
}
