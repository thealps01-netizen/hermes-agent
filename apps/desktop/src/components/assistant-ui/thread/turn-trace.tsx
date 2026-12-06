import { useAuiState } from '@assistant-ui/react'
import { type FC, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { formatElapsed, useElapsedSeconds } from '@/components/chat/activity-timer'
import { Codicon } from '@/components/ui/codicon'
import { useI18n } from '@/i18n'

import { type TraceLane, traceLayout, type TraceNode, type TraceNodeState, type TracePath, type TraceStep } from './trace-layout'

/**
 * The turn trace: a theme that sets `--portal-run-trace: on` (store/theme-switches.ts) gets each
 * response — the turn's assistant messages and background results — as one card. A header says how
 * long the turn worked and how many steps and subagents it took; under it every step (thinking, each
 * tool call, each subagent, a background result) sits on one lane drawn as a single SVG, the
 * subagents on a second lane that forks off and rejoins; text the agent wrote between steps is a quiet
 * line inside the card; the answer after the last step stays outside it. A settled turn folds to its
 * header; clicking the header opens it.
 *
 * Hermes renders the parts (tool rows, delegation rows, thinking); this component only finds them in
 * the DOM, marks which belong in the card, and draws the card and the lanes from their positions, so
 * the lane always meets every node however the rows above it change height.
 */

const PART_SELECTOR = [
  ":scope > [data-slot='aui_assistant-message-root'] > [data-slot='aui_assistant-message-content'] > *",
  ":scope > [data-slot='aui_system-message-root'] [data-slot='aui_background-result']"
].join(', ')

const STEP_ROW_SELECTOR = "[data-tool-row], [data-slot='delegate-row']"

export type TracePartKind = 'plain' | 'say' | 'steps'

export interface TracePart {
  element: HTMLElement
  kind: TracePartKind
  /** In the card (true), or the answer after the turn's last step (false). */
  inCard: boolean
  steps: {
    head: HTMLElement
    /** `say`: the agent's text between steps, drawn as a narration node and never counted as a step. */
    kind: 'say' | 'step'
    lane: TraceLane
    row: HTMLElement
    state: TraceNodeState
    subagent: boolean
  }[]
}

function rowState(row: HTMLElement): TraceNodeState {
  if (row.matches("[data-slot='delegate-row']")) {
    const status = row.dataset.status

    // `dispatched` is a background child nothing is watching (delegate-model.ts): not shown as running.
    return status === 'failed' ? 'failed' : status === 'live' ? 'live' : 'done'
  }

  if (row.dataset.toolStatus === 'error') {
    return 'failed'
  }

  return row.dataset.toolStatus === 'running' || row.querySelector('.glyph-spinner') ? 'live' : 'done'
}

/**
 * The response's parts in document order, each with the steps it holds; the parts after the last
 * step (the answer) are out of the card, and the text parts before it are the card's quiet lines.
 */
export function traceParts(group: HTMLElement): TracePart[] {
  const parts: TracePart[] = [...group.querySelectorAll<HTMLElement>(PART_SELECTOR)].map(element => {
    const steps: TracePart['steps'] = []

    if (element.matches("[data-slot='aui_thinking-disclosure'], [data-slot='aui_background-result']")) {
      const head = element.querySelector<HTMLElement>("[data-slot='disclosure-row']") ?? element
      steps.push({ head, kind: 'step', lane: 0, row: element, state: element.querySelector('.glyph-spinner') ? 'live' : 'done', subagent: false })
    } else {
      for (const row of element.querySelectorAll<HTMLElement>(STEP_ROW_SELECTOR)) {
        const subagent = row.matches("[data-slot='delegate-row']")

        // A tool row a subagent's row shows for its own work is part of that subagent's step.
        if (!subagent && row.parentElement?.closest("[data-slot='delegate-row']")) {
          continue
        }

        const head =
          row.querySelector<HTMLElement>(subagent ? "[data-slot='delegate-head']" : "[data-slot='disclosure-row']") ?? row

        steps.push({ head, kind: 'step', lane: subagent ? 1 : 0, row, state: rowState(row), subagent })
      }

      // A run folded to its summary, or a tool card with no rows, is one step.
      if (!steps.length && element.matches("[data-slot='tool-block'], [data-tool-group]")) {
        const head = element.querySelector<HTMLElement>('[data-tool-summary]') ?? element
        steps.push({ head, kind: 'step', lane: 0, row: element, state: element.querySelector('.glyph-spinner') ? 'live' : 'done', subagent: false })
      }
    }

    const kind: TracePartKind = steps.length ? 'steps' : element.matches('.aui-md') ? 'say' : 'plain'

    return { element, inCard: true, kind, steps }
  })

  const last = parts.findLastIndex(part => part.kind === 'steps')

  parts.forEach((part, index) => {
    part.inCard = index <= last

    // Text between steps sits on the lane as a narration node, level with its first line.
    if (part.kind === 'say' && part.inCard) {
      part.steps.push({ head: part.element, kind: 'say', lane: 0, row: part.element, state: 'done', subagent: false })
    }
  })

  return parts
}

interface TraceGeometry {
  cardHeight: number
  live: boolean
  nodes: TraceNode[]
  paths: TracePath[]
  steps: number
  subagents: number
}

const EMPTY: TraceGeometry = { cardHeight: 0, live: false, nodes: [], paths: [], steps: 0, subagents: 0 }

/** Mark the parts for the theme's CSS, and measure the card and the lanes (folded: the header only). */
function measure(group: HTMLElement, header: HTMLElement | null, folded: boolean): TraceGeometry {
  const parts = traceParts(group)
  const all = parts.flatMap(part => part.steps)

  for (const part of parts) {
    const role = part.inCard ? (part.kind === 'say' ? 'say' : 'in') : 'tail'

    if (part.element.dataset.tracePart !== role) {
      part.element.dataset.tracePart = role
    }
  }

  // The answer's first part keeps its distance from the card's edge (altitude.css).
  const firstTail = parts.find(part => !part.inCard)?.element

  for (const part of parts) {
    part.element.toggleAttribute('data-trace-first-tail', part.element === firstTail)
  }

  const counts = {
    steps: all.filter(step => !step.subagent && step.kind === 'step').length,
    subagents: all.filter(step => step.subagent).length
  }
  const live = all.some(step => step.state === 'live')

  if (!all.length) {
    return { ...EMPTY, live }
  }

  const top = group.getBoundingClientRect().top
  const headerBottom = header ? header.getBoundingClientRect().bottom - top : 0

  if (folded) {
    return { ...EMPTY, ...counts, cardHeight: Math.round(headerBottom + 8), live }
  }

  const steps: TraceStep[] = all.map(step => {
    const box = step.head.getBoundingClientRect()
    // A narration may wrap: its node is level with the first line (padding 6px + half a 20px line).
    const middle = step.kind === 'say' ? Math.min(box.height / 2, 16) : box.height / 2

    return { kind: step.kind, lane: step.lane, state: step.state, y: Math.round((box.top - top + middle) * 10) / 10 }
  })

  const lastInCard = parts.filter(part => part.inCard).at(-1)?.element
  const bottom = lastInCard ? lastInCard.getBoundingClientRect().bottom - top : headerBottom

  return { ...counts, ...traceLayout(steps), cardHeight: Math.round(bottom + 10), live }
}

const sameGeometry = (a: TraceGeometry, b: TraceGeometry) => JSON.stringify(a) === JSON.stringify(b)

export interface TurnTraceProps {
  children: ReactNode
  /** The response's messages, by id (response-group.tsx). */
  ids: readonly string[]
}

interface TurnTiming {
  running: boolean
  /** When the first message of the response was created (ms), or null. */
  since: null | number
  /** Seconds from `since` to the end of the last message, once it reports its duration; else null. */
  total: null | number
}

interface TimedMessage {
  id: string
  role?: string
  createdAt?: Date
  status?: { type?: string }
  metadata?: { custom?: Record<string, unknown> }
}

const timeOf = (message: TimedMessage | undefined): null | number => {
  const ms = message?.createdAt?.getTime?.()

  return typeof ms === 'number' && Number.isFinite(ms) ? ms : null
}

/**
 * How long the response took, from the message that asked (the user's message right before it, else
 * the response's first message) to the end of its last message: the last message's start plus its
 * duration while the stream reported one, else its own time (a message loaded from storage carries the
 * time its row was stored, and no duration). Never "now": a settled turn's length does not grow.
 */
export function readTiming(messages: readonly unknown[], ids: readonly string[]): string {
  const list = messages as readonly TimedMessage[]
  const index = new Map(list.map((message, position) => [message.id, position]))
  const own = ids.flatMap(id => {
    const position = index.get(id)

    return position === undefined ? [] : [list[position]!]
  })

  const firstPosition = index.get(ids[0] ?? '')
  const asked = firstPosition ? list[firstPosition - 1] : undefined
  const since = timeOf(asked?.role === 'user' ? asked : own[0])
  const last = own.at(-1)
  const lastStart = timeOf(last)
  const lastDuration = last?.metadata?.custom?.durationS
  const running = own.some(message => message.status?.type === 'running')
  const end = lastStart === null ? null : lastStart + (typeof lastDuration === 'number' ? lastDuration * 1000 : 0)
  const total = !running && since !== null && end !== null ? Math.max(0, Math.round((end - since) / 1000)) : null

  // A string, so the selector's result compares equal across the stream's token flushes.
  return JSON.stringify({ running, since, total } satisfies TurnTiming)
}

export const TurnTrace: FC<TurnTraceProps> = ({ children, ids }) => {
  const { t } = useI18n()
  const groupRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLButtonElement>(null)
  const timing = JSON.parse(useAuiState(s => readTiming(s.thread.messages, ids))) as TurnTiming
  const [geometry, setGeometry] = useState<TraceGeometry>(EMPTY)
  const working = timing.running || geometry.live
  // A response that mounts settled (history) starts folded; one that mounts working starts open.
  const [folded, setFolded] = useState(() => !timing.running)
  // Once the user opens or closes the card, the turn's own state no longer folds or opens it.
  const [userChose, setUserChose] = useState(false)
  // The working state seen last render, and whether a finish is waiting to fold the card.
  const [seenWorking, setSeenWorking] = useState(working)
  const [foldPending, setFoldPending] = useState(false)

  if (seenWorking !== working) {
    setSeenWorking(working)

    if (!userChose) {
      if (working) {
        setFolded(false)
        setFoldPending(false)
      } else {
        setFoldPending(true)
      }
    }
  }

  const remeasure = useCallback(() => {
    const group = groupRef.current

    if (!group) {
      return
    }

    const next = measure(group, headerRef.current, folded)
    setGeometry(previous => (sameGeometry(previous, next) ? previous : next))
  }, [folded])

  useLayoutEffect(() => {
    remeasure()

    const group = groupRef.current

    if (!group) {
      return
    }

    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(remeasure)
    }

    const resize = new ResizeObserver(schedule)
    resize.observe(group)

    const mutation = new MutationObserver(schedule)
    mutation.observe(group, {
      attributeFilter: ['data-status', 'data-tool-group-open', 'data-drawer-phase', 'data-tool-open'],
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true
    })

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      mutation.disconnect()
    }
  }, [remeasure])

  // A turn that finishes while on screen folds a moment later, unless the user opened or closed it.
  useEffect(() => {
    if (!foldPending || userChose) {
      return
    }

    const timer = window.setTimeout(() => {
      setFolded(true)
      setFoldPending(false)
    }, 1400)

    return () => window.clearTimeout(timer)
  }, [foldPending, userChose])

  const elapsed = useElapsedSeconds(working, `turn-trace:${ids[0] ?? ''}`, timing.since ?? undefined)
  // Settled: the turn's own length, never the time since it started (that grows after a reload).
  const seconds = working ? elapsed : timing.total
  const hasSteps = geometry.steps + geometry.subagents > 0

  const toggle = () => {
    setUserChose(true)
    setFolded(value => !value)
  }

  return (
    <div
      className="group relative isolate flex min-w-0 flex-col gap-(--scaffold-block-gap)"
      data-slot="aui_response-group"
      data-trace-folded={hasSteps && folded ? '' : undefined}
      data-trace-working={working ? '' : undefined}
      data-turn-trace={hasSteps ? '' : undefined}
      ref={groupRef}
    >
      {hasSteps && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10"
            data-slot="turn-trace-card"
            style={{ height: geometry.cardHeight }}
          />
          {!folded && (
            <svg
              aria-hidden
              className="pointer-events-none absolute top-0 left-0 overflow-visible"
              data-slot="turn-trace-lanes"
              height={geometry.cardHeight}
              width={56}
            >
              {geometry.paths.map(path => (
                <path d={path.d} data-lane={path.lane} fill="none" key={`${path.lane}:${path.d}`} />
              ))}
              {geometry.nodes.map(node =>
                node.shape === 'diamond' ? (
                  <rect
                    data-lane={node.lane}
                    data-shape="diamond"
                    height={6}
                    key={`${node.lane}:${node.cy}`}
                    transform={`rotate(45 ${node.cx} ${node.cy})`}
                    width={6}
                    x={node.cx - 3}
                    y={node.cy - 3}
                  />
                ) : (
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    data-hollow={node.hollow ? '' : undefined}
                    data-lane={node.lane}
                    data-state={node.state}
                    key={`${node.lane}:${node.cy}`}
                    r={node.r}
                  />
                )
              )}
            </svg>
          )}
          <button
            aria-expanded={!folded}
            className="flex min-w-0 items-center text-left"
            data-slot="turn-trace-head"
            onClick={toggle}
            ref={headerRef}
            type="button"
          >
            <Codicon data-slot="turn-trace-chevron" name="chevron-down" />
            <span data-slot="turn-trace-title">
              {working
                ? t.assistant.thread.traceWorking
                : seconds !== null && t.assistant.thread.traceWorkedFor(formatElapsed(seconds))}
            </span>
            <span data-slot="turn-trace-meta">
              {[
                geometry.steps ? t.assistant.thread.traceSteps(geometry.steps) : null,
                geometry.subagents ? t.assistant.thread.traceSubagents(geometry.subagents) : null,
                working && seconds !== null ? formatElapsed(seconds) : null
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </button>
        </>
      )}
      {children}
    </div>
  )
}
