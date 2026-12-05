import { afterEach, describe, expect, it } from 'vitest'

import { readThemeSwitch } from './theme-switches'

describe('readThemeSwitch', () => {
  afterEach(() => {
    window.document.documentElement.style.removeProperty('--portal-run-trace')
  })

  it('is on only when the theme sets the property to "on"', () => {
    const root = window.document.documentElement

    expect(readThemeSwitch('--portal-run-trace', root)).toBe(false)

    root.style.setProperty('--portal-run-trace', ' on ')
    expect(readThemeSwitch('--portal-run-trace', root)).toBe(true)

    root.style.setProperty('--portal-run-trace', 'off')
    expect(readThemeSwitch('--portal-run-trace', root)).toBe(false)
  })

  it('reads off without a document', () => {
    expect(readThemeSwitch('--portal-run-trace', null)).toBe(false)
  })
})
