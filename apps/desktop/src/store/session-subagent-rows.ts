import { computed } from 'nanostores'

import { $liveWorkRosterRoutes, hasAmbiguousRosterRoute, sessionsWithHydratedProjects } from './live-work-roster'
import { $portalProjectSessions } from './portal-projects'
import { $sessions, lineageAliases } from './session'
import { $sessionStates } from './session-states'
import { $sessionSubagentSummaryById } from './session-subagent-summary'
import { $subagentsBySession, type SubagentProgress, type SubagentStatus } from './subagents'

/** One subagent under its parent chat's sidebar row. */
export interface SessionSubagentRow {
  /** The tool it is running right now, while it runs. */
  currentTool?: string
  /** Wall time once it ended, in seconds. */
  durationSeconds?: number
  goal: string
  id: string
  model?: string
  /** Its own chat, once it reported one: what the row opens. */
  sessionId?: string
  /** Epoch ms. */
  startedAt: number
  status: SubagentStatus
}

const EMPTY: readonly SessionSubagentRow[] = Object.freeze([])

const isLive = (status: SubagentStatus) => status === 'running' || status === 'queued'

/**
 * The subagents a chat's sidebar row lists: the direct children of its latest turn, oldest first.
 * Hermes keeps a turn's finished children until the chat's next turn starts (subagents.ts), so they
 * stay listed after they end. Nested children belong to their own parent, not the chat's row.
 */
export function subagentRows(items: readonly SubagentProgress[]): readonly SessionSubagentRow[] {
  const ids = new Set(items.map(item => item.id))

  const rows = items
    .filter(item => !item.parentId || !ids.has(item.parentId))
    .sort((a, b) => a.startedAt - b.startedAt || a.taskIndex - b.taskIndex || a.id.localeCompare(b.id))
    .map(item => ({
      currentTool: isLive(item.status) ? item.currentTool : undefined,
      durationSeconds: item.durationSeconds,
      goal: item.goal,
      id: item.id,
      model: item.model,
      sessionId: item.sessionId,
      startedAt: item.startedAt,
      status: item.status
    }))

  return rows.length ? rows : EMPTY
}

const sameRow = (a: SessionSubagentRow, b: SessionSubagentRow) =>
  a.id === b.id &&
  a.status === b.status &&
  a.goal === b.goal &&
  a.currentTool === b.currentTool &&
  a.durationSeconds === b.durationSeconds &&
  a.model === b.model &&
  a.sessionId === b.sessionId &&
  a.startedAt === b.startedAt

const sameRows = (a: readonly SessionSubagentRow[] | undefined, b: readonly SessionSubagentRow[]) =>
  a !== undefined && a.length === b.length && a.every((row, i) => sameRow(row, b[i]!))

let cached: Readonly<Record<string, readonly SessionSubagentRow[]>> = {}

/**
 * Subagent rows by every id a sidebar row may carry for the chat (its lineage aliases), the way
 * `$sessionSubagentSummaryById` keys its counts. Rows come from the live event feed; a chat no feed
 * speaks for (off screen, after a reload) falls back to the gateway roster's running tasks.
 * Unchanged lists keep their identity so a row re-renders only when its own subagents move.
 */
export const $sessionSubagentRowsById = computed(
  [$subagentsBySession, $sessionStates, $sessions, $portalProjectSessions, $liveWorkRosterRoutes, $sessionSubagentSummaryById],
  (bySession, states, sessions, projectSessions, routes, summaries) => {
    const next: Record<string, readonly SessionSubagentRow[]> = {}
    const lineageRows = sessionsWithHydratedProjects(sessions, projectSessions)

    for (const [runtimeId, items] of Object.entries(bySession)) {
      if (!items.length) {
        continue
      }

      const aliases = lineageAliases(states[runtimeId]?.storedSessionId ?? runtimeId, lineageRows)

      // Two owners claim one id: list nothing rather than another chat's subagents.
      if (hasAmbiguousRosterRoute(aliases, routes)) {
        continue
      }

      const rows = subagentRows(items)

      for (const alias of aliases) {
        if ((next[alias]?.length ?? 0) < rows.length) {
          next[alias] = rows
        }
      }
    }

    for (const [id, summary] of Object.entries(summaries)) {
      if (!next[id] && summary.tasks.length) {
        next[id] = summary.tasks.map(task => ({ goal: task.goal, id: task.id, startedAt: task.startedAt, status: task.status }))
      }
    }

    const keys = Object.keys(next)
    const stable: Record<string, readonly SessionSubagentRow[]> = {}

    for (const key of keys) {
      stable[key] = sameRows(cached[key], next[key]!) ? cached[key]! : next[key]!
    }

    const unchanged = keys.length === Object.keys(cached).length && keys.every(key => stable[key] === cached[key])

    return unchanged ? cached : (cached = stable)
  }
)
