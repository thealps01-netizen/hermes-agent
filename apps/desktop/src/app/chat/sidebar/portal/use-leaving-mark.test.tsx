import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LEAVING_MARK_FALLBACK_MS, useLeavingMark } from './use-leaving-mark'

let mark: ReturnType<typeof useLeavingMark>

// The hook's own result, read directly: jsdom's animation events depend on React's vendor-prefix
// detection, so the handler is called with the two fields it reads.
function Card({ selected }: { selected: boolean }) {
  mark = useLeavingMark(selected)

  return null
}

const cardNode = {} as HTMLElement
const childNode = {} as HTMLElement

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useLeavingMark', () => {
  it('marks only a card that was selected and is no longer', () => {
    const { rerender } = render(<Card selected={false} />)

    expect(mark.leaving).toBe(false)

    rerender(<Card selected />)
    expect(mark.leaving).toBe(false)

    rerender(<Card selected={false} />)
    expect(mark.leaving).toBe(true)
  })

  it("ends on the card's own animation end, not on a child's", () => {
    const { rerender } = render(<Card selected />)

    rerender(<Card selected={false} />)
    act(() => mark.onAnimationEnd({ currentTarget: cardNode, target: childNode }))
    expect(mark.leaving).toBe(true)

    act(() => mark.onAnimationEnd({ currentTarget: cardNode, target: cardNode }))
    expect(mark.leaving).toBe(false)
  })

  it('ends by itself when nothing animates, and at once when the card is selected again', () => {
    const { rerender } = render(<Card selected />)

    rerender(<Card selected={false} />)
    act(() => {
      vi.advanceTimersByTime(LEAVING_MARK_FALLBACK_MS)
    })
    expect(mark.leaving).toBe(false)

    rerender(<Card selected />)
    rerender(<Card selected={false} />)
    expect(mark.leaving).toBe(true)
    rerender(<Card selected />)
    expect(mark.leaving).toBe(false)
  })
})
