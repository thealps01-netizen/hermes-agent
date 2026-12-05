import { describe, expect, it } from 'vitest'

import { subagentRows } from './session-subagent-rows'
import type { SubagentProgress } from './subagents'

const item = (id: string, extra: Partial<SubagentProgress> = {}): SubagentProgress => ({
  filesRead: [],
  filesWritten: [],
  goal: id,
  id,
  parentId: null,
  startedAt: 0,
  status: 'running',
  stream: [],
  taskCount: 1,
  taskIndex: 0,
  updatedAt: 0,
  ...extra
})

describe('subagentRows', () => {
  it('lists the direct children oldest first, leaving nested ones to their own parent', () => {
    const rows = subagentRows([
      item('b', { startedAt: 20 }),
      item('a', { startedAt: 10 }),
      item('a.1', { parentId: 'a', startedAt: 15 }),
      item('orphan', { parentId: 'gone', startedAt: 30 })
    ])

    expect(rows.map(row => row.id)).toEqual(['a', 'b', 'orphan'])
  })

  it('names the running tool only while the child runs, and keeps its own chat id', () => {
    const [live, done] = subagentRows([
      item('live', { currentTool: 'terminal', sessionId: 'child-1', startedAt: 1 }),
      item('done', { currentTool: 'terminal', durationSeconds: 12, startedAt: 2, status: 'completed' })
    ])

    expect(live).toMatchObject({ currentTool: 'terminal', sessionId: 'child-1', status: 'running' })
    expect(done).toMatchObject({ currentTool: undefined, durationSeconds: 12, status: 'completed' })
  })

  it('returns one shared empty list for no children', () => {
    expect(subagentRows([])).toBe(subagentRows([]))
  })
})
