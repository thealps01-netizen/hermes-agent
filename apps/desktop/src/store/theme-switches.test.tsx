import { afterEach, describe, expect, it } from 'vitest'

import { readThemeNumber, readThemeSwitch } from './theme-switches'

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

describe('readThemeNumber', () => {
  afterEach(() => {
    window.document.documentElement.style.removeProperty('--portal-title-band-native')
  })

  it('reads a whole number and nothing else', () => {
    const root = window.document.documentElement

    expect(readThemeNumber('--portal-title-band-native', root)).toBeNull()

    root.style.setProperty('--portal-title-band-native', ' 40 ')
    expect(readThemeNumber('--portal-title-band-native', root)).toBe(40)

    root.style.setProperty('--portal-title-band-native', '40px')
    expect(readThemeNumber('--portal-title-band-native', root)).toBeNull()

    root.style.setProperty('--portal-title-band-native', '40.5')
    expect(readThemeNumber('--portal-title-band-native', root)).toBeNull()
    expect(readThemeNumber('--portal-title-band-native', null)).toBeNull()
  })
})
