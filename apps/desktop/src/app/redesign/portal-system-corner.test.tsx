// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { $gatewayState } from '@/store/session'
import { $shellChoice } from '@/store/shell-variant'
import { $themeStatusCorner } from '@/store/theme-switches'
import { stubMenuDomApis } from '@/test/jsdom'

import { PortalSystemCorner } from './portal-status-bar'

function Corner() {
  return (
    <RootTooltipProvider>
      <PortalSystemCorner>
        <p>readouts</p>
      </PortalSystemCorner>
    </RootTooltipProvider>
  )
}

beforeEach(() => {
  stubMenuDomApis()
  $shellChoice.set(true)
})

afterEach(() => {
  cleanup()
  $themeStatusCorner.set(false)
})

describe('the rail system corner (--portal-status-corner)', () => {
  it('renders nothing unless the theme turns it on', () => {
    const { container } = render(<Corner />)

    expect(container.textContent).toBe('')
  })

  it("shows the gateway's health and mounts the readouts only while open", () => {
    $themeStatusCorner.set(true)
    $gatewayState.set('open')
    render(<Corner />)

    const button = screen.getByRole('button', { name: 'System status' })

    expect(button.getAttribute('data-tone')).toBe('online')
    expect(screen.queryByText('readouts')).toBeNull()

    fireEvent.click(button)
    expect(screen.getByText('readouts')).toBeTruthy()
  })

  it('turns to the attention tone when the gateway is down', () => {
    $themeStatusCorner.set(true)
    $gatewayState.set('error')
    render(<Corner />)

    expect(screen.getByRole('button', { name: 'System status' }).getAttribute('data-tone')).toBe('offline')
  })
})
