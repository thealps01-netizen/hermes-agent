// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { en } from '@/i18n/en'
import { $sidebarStatusFilter, toggleSidebarStatusFilter } from '@/store/layout'
import { $portalShell, $shellChoice } from '@/store/shell-variant'
import { claimSimplifiedNewSession } from '@/store/simplified-new-session'
import { $themeCompactSidebarHead } from '@/store/theme-switches'
import { stubMenuDomApis } from '@/test/jsdom'

import { PORTAL_STATUS_CHIPS, PortalActiveFilterBar, PortalStatusChips, resetPortalSidebarFilters } from './portal-filter-menu'
import { PortalSidebarHead, usePortalSidebarSearch } from './portal-sidebar-head'

const f = en.sidebar.filter

function Head() {
  const search = usePortalSidebarSearch(() => undefined)

  return <PortalSidebarHead search={search} />
}

beforeEach(() => {
  stubMenuDomApis()
  resetPortalSidebarFilters()
})

afterEach(() => {
  cleanup()
  resetPortalSidebarFilters()
  $themeCompactSidebarHead.set(false)
})

describe('compact sidebar header status chips', () => {
  it('toggles each status in the shared filter, the same store the menu writes', () => {
    render(<PortalStatusChips />)

    const working = screen.getByRole('button', { name: f.working })

    expect(working.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(working)
    expect($sidebarStatusFilter.get()).toEqual(['working'])
    expect(working.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: f.needsInput }))
    expect($sidebarStatusFilter.get()).toEqual(['working', 'needs-input'])

    fireEvent.click(working)
    expect($sidebarStatusFilter.get()).toEqual(['needs-input'])
  })

  it('the filter bar leaves out what the chips already show, but still names the rest', () => {
    const { container, rerender } = render(<PortalActiveFilterBar omitStatuses={PORTAL_STATUS_CHIPS} />)

    toggleSidebarStatusFilter('working')
    rerender(<PortalActiveFilterBar omitStatuses={PORTAL_STATUS_CHIPS} />)
    expect(container.textContent).toBe('')

    toggleSidebarStatusFilter('draft')
    rerender(<PortalActiveFilterBar omitStatuses={PORTAL_STATUS_CHIPS} />)
    expect(screen.getByRole('status').textContent).toContain(f.draft)
    expect(screen.getByRole('status').textContent).not.toContain(f.working)
  })
})

describe('compact sidebar header', () => {
  it('stays the classic header while the theme leaves the switch off', () => {
    render(
      <MemoryRouter>
        <RootTooltipProvider>
          <Head />
        </RootTooltipProvider>
      </MemoryRouter>
    )

    expect(screen.getByRole('button', { name: f.filters })).toBeTruthy()
    expect(screen.queryByRole('button', { name: en.sidebar.nav['new-session'] })).toBeNull()
  })

  it('puts New chat beside search and opens the sort & filter menu from the heading', () => {
    $themeCompactSidebarHead.set(true)
    $shellChoice.set(true)
    expect($portalShell.get()).toBe(true)
    const command = vi.fn(() => true)
    const release = claimSimplifiedNewSession(command)

    render(
      <MemoryRouter>
        <RootTooltipProvider>
          <Head />
        </RootTooltipProvider>
      </MemoryRouter>
    )

    expect(screen.queryByRole('button', { name: f.filters })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en.sidebar.nav['new-session'] }))
    expect(command).toHaveBeenCalledOnce()

    fireEvent.pointerDown(screen.getByRole('button', { name: `${en.simplifiedAgents.chats}: ${f.filters}` }), {
      button: 0,
      ctrlKey: false
    })
    expect(screen.getByText(f.ordering)).toBeTruthy()

    release()
  })
})
