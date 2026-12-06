// @vitest-environment jsdom
import { IconSearch } from '@tabler/icons-react'
import { cleanup, render } from '@testing-library/react'
import { atom } from 'nanostores'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { provideClassicIcons, providePortalPresentation } from '@/store/shell-presentation'

import { Codicon } from './codicon'
import { PixelIcon, shellIcon } from './pixel-icon'

const portal = atom(true)
const classic = atom(false)
const Search = shellIcon(IconSearch, 'Search')

beforeEach(() => {
  providePortalPresentation(portal)
  provideClassicIcons(classic)
  portal.set(true)
  classic.set(false)
})

afterEach(cleanup)

describe('classic icons in the portal shell (--portal-classic-icons)', () => {
  it('draws the pixel set in the portal shell by default', () => {
    const { container } = render(
      <>
        <Codicon name="search" />
        <Search />
        <PixelIcon name="chevron-right" />
      </>
    )

    expect(container.querySelectorAll('[data-icon-set="pixel"]')).toHaveLength(3)
  })

  it('draws the classic glyphs when the theme asks for them', () => {
    classic.set(true)
    const { container } = render(
      <>
        <Codicon name="search" />
        <Search />
        <PixelIcon className="mark" name="chevron-right" />
      </>
    )

    expect(container.querySelectorAll('[data-icon-set="pixel"]')).toHaveLength(0)
    expect(container.querySelector('i.codicon.codicon-search')).toBeTruthy()
    expect(container.querySelectorAll('svg.tabler-icon')).toHaveLength(2)
    // A pixel name with a classic twin keeps the caller's class on the twin.
    expect(container.querySelector('svg.tabler-icon.mark')).toBeTruthy()
  })

  it('stays classic outside the portal shell whatever the theme says', () => {
    portal.set(false)
    const { container } = render(<Codicon name="search" />)

    expect(container.querySelector('i.codicon')).toBeTruthy()
  })
})
