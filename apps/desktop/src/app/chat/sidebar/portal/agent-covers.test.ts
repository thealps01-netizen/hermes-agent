import { describe, expect, it } from 'vitest'

import { AGENT_COVERS, agentCovers } from './agent-covers'

type Agent = { key: string; isDefault?: boolean }

const covers = (agents: Agent[]) =>
  agentCovers(
    agents,
    agent => agent.key,
    agent => Boolean(agent.isDefault)
  )

const ids = (map: Map<string, { id: string }>, keys: string[]) => keys.map(key => map.get(key)?.id)

describe('agentCovers', () => {
  it('gives the default agent the first cover and the rest by key order', () => {
    const map = covers([{ key: 'sandbox' }, { key: 'default', isDefault: true }, { key: 'emh' }, { key: 'researcher' }])

    expect(ids(map, ['default', 'emh', 'researcher', 'sandbox'])).toEqual(AGENT_COVERS.slice(0, 4).map(cover => cover.id))
  })

  it('keeps a cover with its agent when cards are reordered', () => {
    const before = covers([{ key: 'a', isDefault: true }, { key: 'b' }, { key: 'c' }])
    const after = covers([{ key: 'c' }, { key: 'b' }, { key: 'a', isDefault: true }])

    expect(ids(after, ['a', 'b', 'c'])).toEqual(ids(before, ['a', 'b', 'c']))
  })

  it('gives distinct covers up to the set size, then repeats', () => {
    const agents = Array.from({ length: AGENT_COVERS.length + 1 }, (_, index) => ({ key: `agent-${String(index).padStart(2, '0')}` }))
    const map = covers(agents)
    const first = ids(map, agents.slice(0, AGENT_COVERS.length).map(agent => agent.key))

    expect(new Set(first).size).toBe(AGENT_COVERS.length)
    expect(map.get(agents.at(-1)!.key)?.id).toBe(AGENT_COVERS[0]!.id)
  })
})
