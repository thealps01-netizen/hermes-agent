// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'

import { traceParts } from './turn-trace'

/** A response group as Hermes renders it: assistant messages' parts, then a background result.
 *  The markup is this file's own constant fixtures, never user input. */
function group(html: string): HTMLElement {
  const root = document.createElement('div')
  root.innerHTML = html

  return root
}

const message = (parts: string) =>
  `<div data-slot="aui_assistant-message-root"><div data-slot="aui_assistant-message-content">${parts}</div></div>`

const toolRun = (rows: string) => `<div data-slot="tool-block" data-tool-group>${rows}</div>`
const toolRow = (live = false) =>
  `<div data-tool-row><div><div data-slot="disclosure-row">${live ? '<span class="glyph-spinner"></span>' : ''}</div></div></div>`
const subagent = (status: string) => `<div data-slot="delegate-row" data-status="${status}"><div data-slot="delegate-head"></div></div>`

describe('traceParts', () => {
  it('puts every part up to the last step in the card, the text between steps as quiet lines, the answer after', () => {
    const parts = traceParts(
      group(
        message(
          `<div data-slot="aui_thinking-disclosure"><div data-slot="disclosure-row"></div></div>` +
            toolRun(toolRow()) +
            `<div class="aui-md">between</div>` +
            toolRun(toolRow() + toolRow(true)) +
            `<div class="aui-md">answer</div>`
        )
      )
    )

    expect(parts.map(part => [part.kind, part.inCard])).toEqual([
      ['steps', true],
      ['steps', true],
      ['say', true],
      ['steps', true],
      ['say', false]
    ])
    expect(parts.flatMap(part => part.steps.map(step => step.state))).toEqual(['done', 'done', 'done', 'live'])
  })

  it('puts subagents on the second lane, a dispatched one drawn finished, and a background result on the main lane', () => {
    const parts = traceParts(
      group(
        message(`<div data-slot="tool-block" data-delegate-card>${subagent('live')}${subagent('dispatched')}${subagent('failed')}</div>`) +
          `<div data-slot="aui_system-message-root"><div data-slot="aui_background-result"><div data-slot="disclosure-row"></div></div></div>` +
          message(`<div class="aui-md">answer</div>`)
      )
    )

    const steps = parts.flatMap(part => part.steps.map(step => [step.lane, step.state, step.subagent]))

    expect(steps).toEqual([
      [1, 'live', true],
      [1, 'done', true],
      [1, 'failed', true],
      [0, 'done', false]
    ])
    expect(parts.at(-1)?.inCard).toBe(false)
  })

  it('counts a run folded to its summary as one step', () => {
    const parts = traceParts(group(message(`<div data-slot="tool-block" data-tool-group><div data-tool-summary></div></div>`)))

    expect(parts[0]?.steps).toHaveLength(1)
  })

  it('finds no steps in a plain answer', () => {
    const parts = traceParts(group(message(`<div class="aui-md">just text</div>`)))

    expect(parts.flatMap(part => part.steps)).toEqual([])
    expect(parts[0]?.inCard).toBe(false)
  })
})
