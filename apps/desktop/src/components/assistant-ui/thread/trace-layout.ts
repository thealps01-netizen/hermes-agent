/**
 * The turn trace's drawing: one lane per agent level down the left of a turn's card, a node on every
 * step, and an S-curve where a subagent's lane forks off the main one and where it rejoins.
 * A port of the approved comp's `draw()` (palette mockup v18), as a pure function of the steps'
 * lanes and heights so it can be tested without a browser.
 */

export type TraceLane = 0 | 1

/** What a step's node shows: finished, running now, failed, or waiting on the user. */
export type TraceNodeState = 'ask' | 'done' | 'failed' | 'live'

export interface TraceStep {
  /** A narration (the agent's text between steps) draws a diamond; every other step a dot. */
  kind?: 'say' | 'step'
  lane: TraceLane
  /** The node's y, in the card's coordinates: level with the step's first line. */
  y: number
  state: TraceNodeState
}

export interface TracePath {
  d: string
  lane: TraceLane
}

export interface TraceNode {
  cx: number
  cy: number
  r: number
  lane: TraceLane
  /** A finished subagent step is an open ring; every other node is filled. */
  hollow: boolean
  shape: 'diamond' | 'dot'
  state: TraceNodeState
}

/** Lane x positions in the card's coordinates (main, subagent). */
export const TRACE_LANE_X: readonly [number, number] = [26, 42]

/**
 * Lane paths and nodes for `steps`, in document order. A straight line joins consecutive steps on
 * the same lane; a main-lane step after a subagent step closes the subagent lane with a curve back
 * into the main one; a subagent step after a main step forks off with a curve.
 */
export function traceLayout(steps: readonly TraceStep[], x: readonly [number, number] = TRACE_LANE_X): {
  nodes: TraceNode[]
  paths: TracePath[]
} {
  const paths: TracePath[] = []
  const nodes: TraceNode[] = []
  let lastMain: null | number = null
  let lastSide: null | number = null

  for (const step of steps) {
    const { lane, y } = step

    if (lane === 0) {
      if (lastMain !== null) {
        paths.push({ d: `M${x[0]} ${lastMain} V${y}`, lane: 0 })
      }

      if (lastSide !== null) {
        paths.push({ d: `M${x[1]} ${lastSide} C${x[1]} ${y - 8},${x[0]} ${y - 12},${x[0]} ${y}`, lane: 1 })
        lastSide = null
      }

      lastMain = y
    } else {
      if (lastSide !== null) {
        paths.push({ d: `M${x[1]} ${lastSide} V${y}`, lane: 1 })
      } else if (lastMain !== null) {
        paths.push({ d: `M${x[0]} ${lastMain} C${x[0]} ${lastMain + 12},${x[1]} ${y - 14},${x[1]} ${y}`, lane: 1 })
      }

      lastSide = y
    }

    const now = step.state === 'live' || step.state === 'ask'

    nodes.push({
      cx: x[lane],
      cy: y,
      hollow: step.state === 'ask' || (lane === 1 && step.state === 'done'),
      lane,
      r: now ? 4 : 3.2,
      shape: step.kind === 'say' ? 'diamond' : 'dot',
      state: step.state
    })
  }

  return { nodes, paths }
}
