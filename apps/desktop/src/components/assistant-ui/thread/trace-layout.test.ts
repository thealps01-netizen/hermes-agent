import { describe, expect, it } from 'vitest'

import { traceLayout, type TraceStep } from './trace-layout'

const step = (lane: 0 | 1, y: number, state: TraceStep['state'] = 'done'): TraceStep => ({ lane, state, y })

describe('traceLayout', () => {
  it('joins main-lane steps with straight lines, one node each', () => {
    const { nodes, paths } = traceLayout([step(0, 17), step(0, 51), step(0, 85)])

    expect(paths).toEqual([
      { d: 'M26 17 V51', lane: 0 },
      { d: 'M26 51 V85', lane: 0 }
    ])
    expect(nodes.map(n => [n.cx, n.cy])).toEqual([
      [26, 17],
      [26, 51],
      [26, 85]
    ])
  })

  it('forks a subagent lane off with a curve, runs it straight, and curves it back in', () => {
    const { paths } = traceLayout([step(0, 17), step(1, 51), step(1, 85), step(0, 119)])

    expect(paths).toEqual([
      { d: 'M26 17 C26 29,42 37,42 51', lane: 1 },
      { d: 'M42 51 V85', lane: 1 },
      { d: 'M26 17 V119', lane: 0 },
      { d: 'M42 85 C42 111,26 107,26 119', lane: 1 }
    ])
  })

  it('leaves a subagent lane open while no main step follows it', () => {
    const { paths } = traceLayout([step(0, 17), step(1, 51)])

    expect(paths).toHaveLength(1)
    expect(paths[0]?.lane).toBe(1)
  })

  it('draws every node as the same dot, the running step and a question a little larger', () => {
    const { nodes } = traceLayout([step(0, 17, 'live'), step(1, 51, 'done'), step(1, 85, 'live'), step(0, 119, 'ask')])

    expect(nodes.map(n => [n.r, n.state])).toEqual([
      [4, 'live'],
      [3.2, 'done'],
      [4, 'live'],
      [4, 'ask']
    ])
    expect(nodes.every(n => Object.keys(n).sort().join() === 'cx,cy,lane,r,state')).toBe(true)
  })

  it('draws nothing for no steps', () => {
    expect(traceLayout([])).toEqual({ nodes: [], paths: [] })
  })

  it('runs the lane past a narration without a node of its own', () => {
    const { nodes, paths } = traceLayout([step(0, 17), { lane: 0, state: 'done', y: 40, kind: 'say' }, step(0, 70)])

    expect(paths).toEqual([
      { d: 'M26 17 V40', lane: 0 },
      { d: 'M26 40 V70', lane: 0 }
    ])
    expect(nodes.map(n => n.cy)).toEqual([17, 70])
  })
})
