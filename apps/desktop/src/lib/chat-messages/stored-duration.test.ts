import { describe, expect, it } from 'vitest'

import { buildToolView } from '@/components/assistant-ui/tool/fallback-model'
import { toChatMessages } from '@/lib/chat-messages'
import type { SessionMessage } from '@/types/hermes'

// The gateway keeps a call's duration in the tool row's display sidecar
// (tui_gateway/tool_progress.py), so a transcript loaded from storage shows
// the same duration the live completion did.
const rows = (metadata: Record<string, unknown>): SessionMessage[] => [
  { role: 'user', content: 'Run it' },
  {
    role: 'assistant',
    content: '',
    tool_calls: [{ id: 'call-1', type: 'function', function: { name: 'terminal', arguments: '{"command":"sleep 2"}' } }]
  },
  {
    role: 'tool',
    name: 'terminal',
    tool_call_id: 'call-1',
    timestamp: 20,
    content: '{"output":"ok","exit_code":0}',
    display_metadata: { tool_result_metadata: metadata }
  }
]

const storedPart = (metadata: Record<string, unknown>) => {
  const part = toChatMessages(rows(metadata))
    .flatMap(message => message.parts)
    .find(candidate => candidate.type === 'tool-call')

  if (!part || part.type !== 'tool-call') {
    throw new Error('no tool part')
  }

  return part
}

describe('a stored tool row', () => {
  it('keeps the duration the gateway stored with it', () => {
    const part = storedPart({ duration_s: 2.5 })

    expect(part.toolResultMetadata?.duration_s).toBe(2.5)
    expect(buildToolView(part as never, '').durationLabel).toBeTruthy()
  })

  it('keeps the stored diff beside the duration', () => {
    const part = storedPart({ duration_s: 1, inline_diff: '--- a\n+++ b' })

    expect(part.toolResultMetadata).toEqual({ duration_s: 1, inline_diff: '--- a\n+++ b' })
  })

  it('shows the duration as the row duration only, never as a line of a failed call details', () => {
    const part = toChatMessages([
      { role: 'user', content: 'Read it' },
      {
        role: 'assistant',
        content: '',
        tool_calls: [{ id: 'call-2', type: 'function', function: { name: 'read_file', arguments: '{"path":"README.md"}' } }]
      },
      {
        role: 'tool',
        name: 'read_file',
        tool_call_id: 'call-2',
        content: '{"error":"File not found: README.md","total_lines":0}',
        display_metadata: { tool_result_metadata: { duration_s: 1.216 } }
      }
    ])
      .flatMap(message => message.parts)
      .find(candidate => candidate.type === 'tool-call')

    const view = buildToolView(part as never, '')

    expect(view.detail).toContain('File not found')
    expect(view.detail).not.toMatch(/duration/i)
    expect(view.durationLabel).toBeTruthy()
  })

  it('ignores a duration that is not a number', () => {
    expect(storedPart({ duration_s: 'soon' }).toolResultMetadata).toBeUndefined()
  })
})
