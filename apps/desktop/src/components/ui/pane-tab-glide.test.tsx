import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PaneTab, PaneTabLabel, PaneTabStrip } from './pane-tab'

// jsdom has no layout: give each tab a box from its data-x/data-w, the strip a box at 0.
function stubLayout() {
  const rect = (x: number, w: number) => ({ bottom: 32, height: 32, left: x, right: x + w, top: 0, width: w, x, y: 0, toJSON: () => ({}) })

  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return rect(Number(this.dataset.x ?? 0), Number(this.dataset.w ?? 600)) as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return Number(this.dataset.w ?? 600)
  })
}

function Strip({ active }: { active: 'a' | 'b' }) {
  return (
    <PaneTabStrip>
      <PaneTab active={active === 'a'} data-w="80" data-x="0" role="tab">
        <PaneTabLabel>Alpha</PaneTabLabel>
      </PaneTab>
      <PaneTab active={active === 'b'} data-w="120" data-x="84" role="tab">
        <PaneTabLabel>Beta</PaneTabLabel>
      </PaneTab>
    </PaneTabStrip>
  )
}

const glide = () => screen.getByRole('tablist').querySelector<HTMLElement>('[data-slot="pane-tab-glide"]')

beforeEach(() => {
  stubLayout()
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => {
    cb(0)

    return 0
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('PaneTabStrip sliding selection card', () => {
  it("sits on the active tab's box, decorative and outside the tab order", () => {
    render(<Strip active="a" />)

    expect(glide()?.style.getPropertyValue('--pane-tab-glide-x')).toBe('0px')
    expect(glide()?.style.getPropertyValue('--pane-tab-glide-w')).toBe('80px')
    expect(glide()?.getAttribute('aria-hidden')).toBe('true')
    expect(screen.getAllByRole('tab')).toHaveLength(2)
  })

  it('moves to the newly active tab, and only glides after its first placement', () => {
    const { rerender } = render(<Strip active="a" />)

    expect(glide()?.dataset.ready).toBe('true')

    act(() => rerender(<Strip active="b" />))

    expect(glide()?.style.getPropertyValue('--pane-tab-glide-x')).toBe('84px')
    expect(glide()?.style.getPropertyValue('--pane-tab-glide-w')).toBe('120px')
  })

  it('renders no card when no tab is active', () => {
    render(
      <PaneTabStrip>
        <PaneTab data-w="80" role="tab">
          <PaneTabLabel>Alpha</PaneTabLabel>
        </PaneTab>
      </PaneTabStrip>
    )

    expect(glide()).toBeNull()
  })
})
