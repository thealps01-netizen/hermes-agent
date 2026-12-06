import { expect, test } from 'vitest'

import { scriptAfter, stepsTurn } from './mock-server.ts'

test('scriptAfter takes the balanced array, brackets inside strings included', () => {
  const text = 'Go E2E_STEPS[{"say":"a ] b"},{"calls":[["t",{"x":"[\\"]"}]]}] and more ]'

  expect(scriptAfter(text, 'E2E_STEPS')).toBe('[{"say":"a ] b"},{"calls":[["t",{"x":"[\\"]"}]]}]')
  expect(scriptAfter('no script', 'E2E_STEPS')).toBeNull()
})

test('stepsTurn answers step N on the Nth completion since the last user message', () => {
  const user = 'E2E_STEPS[{"think":"hm","calls":[["terminal",{"command":"ls"}]]},{"say":"done"}]'

  const first = stepsTurn(user, [{ role: 'user', content: user }])
  expect(first?.think).toBe('hm')
  expect(first?.toolCalls).toEqual([{ args: { command: 'ls' }, name: 'terminal' }])

  const second = stepsTurn(user, [
    { role: 'user', content: user },
    { role: 'assistant', tool_calls: [] },
    { role: 'tool', content: 'ok' }
  ])
  expect(second?.text).toBe('done')
  expect(second?.toolCalls).toEqual([])
  expect(first?.callIdPrefix).not.toBe(second?.callIdPrefix)
})
