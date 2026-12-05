import { describe, expect, it } from 'vitest'

import { luminance } from '../color'
import { BUILTIN_THEMES, skinInShell } from '../presets'

import { altitudeTheme } from '.'

describe('altitude theme', () => {
  it('is a built-in theme, listed only in the redesigned shell', () => {
    expect(BUILTIN_THEMES.altitude).toBe(altitudeTheme)
    expect(skinInShell('altitude', true)).toBe(true)
    expect(skinInShell('altitude', false)).toBe(false)
  })

  it('paints Night in dark mode and Day in light mode', () => {
    expect(altitudeTheme.darkColors?.background.toLowerCase()).toBe('#061538')
    expect(altitudeTheme.colors.background.toLowerCase()).toBe('#e9eef3')
    expect(luminance(altitudeTheme.darkColors!.background)).toBeLessThan(0.4)
    expect(luminance(altitudeTheme.colors.background)).toBeGreaterThan(0.4)
  })

  it('scopes each mode’s variables to that mode and carries the rules for both', () => {
    const css = altitudeTheme.customCSS ?? ''
    const nightAt = css.indexOf(":root.dark[data-shell='portal'][data-custom-skin] {")
    const dayAt = css.indexOf(":root:not(.dark)[data-shell='portal'][data-custom-skin] {")

    expect(nightAt).toBeGreaterThan(0)
    expect(dayAt).toBeGreaterThan(0)
    // Each mode defines the variables the shared rules read.
    expect(css.slice(nightAt, dayAt)).toContain('--alt-window:')
    expect(css.slice(dayAt)).toContain('--alt-window:')
    expect(css).toContain("--portal-font-display: var(--dt-font-chosen, 'Cormorant Garamond')")
    expect(altitudeTheme.typography?.fontSans).toMatch(/^"Inter"/)
  })
})
