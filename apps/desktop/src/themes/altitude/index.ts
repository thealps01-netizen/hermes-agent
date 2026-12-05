/**
 * Altitude: a built-in theme for the redesigned shell. Dark mode is Night (violet window, navy panels,
 * cruising-blue accent), light mode is Day (grey-blue surfaces, ink accent). Its look lives in three
 * stylesheets injected as the theme's customCSS: altitude.css (rules for both modes, reading --alt-*
 * variables), night.css and day.css (each mode's variables). fonts.css bundles its faces.
 */
import './fonts.css'

import { EMOJI_FALLBACK, THAI_SANS_FALLBACK } from '../font-stacks'
import { skinToDesktopTheme } from '../skin'
import type { DesktopTheme, DesktopThemeColors } from '../types'

import rules from './altitude.css?raw'
import day from './day.css?raw'
import night from './night.css?raw'

/** Palette seeds in Hermes skin keys; skinToDesktopTheme derives every other surface from them, the
 *  same way it paints a skin from $HERMES_HOME/skins. */
const NIGHT_SEEDS = {
  background: '#061538',
  ui_text: '#EEF2FF',
  banner_text: '#EEF2FF',
  ui_accent: '#64C5FC',
  banner_accent: '#64C5FC',
  ui_border: '#1F2D55',
  banner_border: '#1F2D55',
  banner_dim: '#97A3CF',
  session_border: '#1F2D55',
  ui_error: '#F28B95',
  completion_menu_bg: '#0F1E4A',
  status_bar_bg: '#061538',
  status_bar_text: '#EEF2FF'
}

const DAY_SEEDS = {
  background: '#E9EEF3',
  ui_text: '#1B2433',
  banner_text: '#1B2433',
  ui_accent: '#141C2E',
  banner_accent: '#141C2E',
  ui_border: '#D3DBE3',
  banner_border: '#D3DBE3',
  banner_dim: '#5E6A7B',
  session_border: '#D3DBE3',
  ui_error: '#B4233F',
  completion_menu_bg: '#F4F7FA',
  status_bar_bg: '#E6ECF1',
  status_bar_text: '#1B2433'
}

function palette(name: string, colors: Record<string, string>): DesktopThemeColors {
  const theme = skinToDesktopTheme({ name, colors })

  if (!theme) {
    throw new Error(`Altitude ${name} palette has no usable colours`)
  }

  return theme.colors
}

export const altitudeTheme: DesktopTheme = {
  name: 'altitude',
  label: 'Altitude',
  description: 'Night: violet sky, navy panels, cruising blue. Day: calm grey-blue, ink accent.',
  colors: palette('altitude-day', DAY_SEEDS),
  darkColors: palette('altitude', NIGHT_SEEDS),
  typography: {
    fontSans: `"Inter", ${THAI_SANS_FALLBACK}, system-ui, sans-serif, ${EMOJI_FALLBACK}`,
    fontUrl: '',
    lineHeight: '1.5',
    letterSpacing: '0'
  },
  customCSS: `${rules}\n${night}\n${day}`
}
