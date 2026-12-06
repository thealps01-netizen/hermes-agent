import { describe, expect, it } from 'vitest'

import { luminance } from '../color'
import { BUILTIN_THEMES, skinInShell } from '../presets'

import { ALTITUDE_THEMES, altitudeBlackTheme, altitudeInkTheme, altitudeTheme } from '.'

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
    // The type is Hermes' own: no faces, weights or tracking of Altitude's.
    expect(css).not.toMatch(/--portal-(font|weight|tracking)-/)
    expect(altitudeTheme.typography).toBeUndefined()
  })

  it('registers Black and Ink as redesign-only themes with one look in both modes', () => {
    for (const theme of [altitudeBlackTheme, altitudeInkTheme]) {
      expect(BUILTIN_THEMES[theme.name]).toBe(theme)
      expect(skinInShell(theme.name, false)).toBe(false)
      expect(theme.darkColors).toBe(theme.colors)
      expect(theme.customCSS).toContain('--alt-window:')
    }

    expect(Object.keys(ALTITUDE_THEMES)).toEqual(['altitude', 'altitude-black', 'altitude-ink'])
  })

  it('Ink draws Slate panels on a white page', () => {
    const css = altitudeInkTheme.customCSS ?? ''
    const panels = css.indexOf(":root[data-shell='portal'][data-custom-skin] :is([data-slot='global-nav'], .portal-sidebar) {")

    expect(css).toContain('--alt-stage: #ffffff;')
    expect(panels).toBeGreaterThan(0)
    // The panels take Slate's light ink and their own --alt-* surfaces, declared on the panels themselves.
    expect(css).toContain('--alt-sheet: #0d1117;')
    expect(css.slice(panels)).toContain('--ui-base: #c9d1d9;')
    expect(css.slice(panels)).toContain('--portal-sidebar-agent-fill: var(--alt-card);')
  })
})
