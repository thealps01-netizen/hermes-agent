import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { clearTypeTransitions } from '@/app/chat/sidebar/portal/portal-type-label'
import { $shellChoice } from '@/store/shell-variant'

import { EffortLadder, effortLadderLevel, PortalSwapText } from './pill-motion'

afterEach(() => {
  cleanup()
  clearTypeTransitions()
  $shellChoice.set(null)
})

describe('effort ladder', () => {
  it('lights one rung per step of the shared scale, none for off or an unknown value', () => {
    expect(['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'HIGH', 'bogus'].map(effortLadderLevel)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 4, 0
    ])
  })

  it('draws every rung and lights the ones up to the level, in Portal only', () => {
    $shellChoice.set(true)
    const { container, rerender } = render(<EffortLadder effort="medium" />)
    const ladder = container.querySelector<HTMLElement>('[data-slot="effort-ladder"]')!

    expect(ladder.getAttribute('aria-hidden')).toBe('true')
    expect(ladder.children).toHaveLength(7)
    expect(ladder.querySelectorAll('[data-on]')).toHaveLength(3)

    rerender(<EffortLadder effort="max" />)
    expect(container.querySelectorAll('[data-on]')).toHaveLength(6)

    act(() => $shellChoice.set(false))
    expect(container.innerHTML).toBe('')
  })
})

describe('PortalSwapText', () => {
  it('renders plain text in Classic', () => {
    $shellChoice.set(false)
    const { container } = render(<PortalSwapText slotKey="t-classic" text="gpt-6" />)

    expect(container.innerHTML).toBe('gpt-6')
  })

  it('types a changed name in, letter by letter, in Portal', () => {
    $shellChoice.set(true)
    const { container, rerender } = render(<PortalSwapText slotKey="t-portal" text="gpt-6" />)

    expect(container.textContent).toBe('gpt-6')
    expect(container.querySelector('[data-transitioning]')).toBeNull()

    rerender(<PortalSwapText slotKey="t-portal" text="claude" />)
    const slot = container.querySelector<HTMLElement>('.portal-composer-swap[data-transitioning="true"]')!

    expect(slot).not.toBeNull()
    expect(slot.querySelector('.portal-type-new')?.textContent).toBe('claude')
    expect(slot.querySelectorAll('.portal-type-new .portal-type-ch')).toHaveLength(6)
  })
})
