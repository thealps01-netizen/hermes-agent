/**
 * Altitude: built-in themes for the redesigned shell, sharing one set of rules.
 * - Altitude: dark mode is Night (violet window, navy panels, cruising-blue accent), light mode is Day
 *   (grey-blue surfaces, ink accent).
 * - Altitude · Slate (id `altitude-black`, kept so a stored pick still finds it): the Slate palette's
 *   cool blue-grey darks, one look in both modes.
 * - Altitude · Ink: Slate side panels on a white page, one look in both modes.
 * altitude.css holds the rules and reads only --alt-* variables; night.css, day.css, black.css and
 * ink.css each set those variables. Each theme's customCSS is the rules plus its own variables, and
 * the app injects it only while that theme is chosen. fonts.css bundles the faces they all use.
 */
import './fonts.css'

import { EMOJI_FALLBACK, THAI_SANS_FALLBACK } from '../font-stacks'
import { skinToDesktopTheme } from '../skin'
import type { DesktopTheme, DesktopThemeColors, DesktopThemeTypography } from '../types'

import rules from './altitude.css?raw'
import black from './black.css?raw'
import day from './day.css?raw'
import ink from './ink.css?raw'
import night from './night.css?raw'

/** Palette seeds in Hermes skin keys; skinToDesktopTheme derives every other surface from them, the
 *  same way it paints a skin from $HERMES_HOME/skins. */
type Seeds = Record<string, string>

const seeds = (
  background: string,
  text: string,
  accent: string,
  border: string,
  dim: string,
  error: string,
  menu: string
): Seeds => ({
  background,
  ui_text: text,
  banner_text: text,
  ui_accent: accent,
  banner_accent: accent,
  ui_border: border,
  banner_border: border,
  banner_dim: dim,
  session_border: border,
  ui_error: error,
  completion_menu_bg: menu,
  status_bar_bg: background,
  status_bar_text: text
})

const NIGHT_SEEDS = seeds('#061538', '#EEF2FF', '#64C5FC', '#1F2D55', '#97A3CF', '#F28B95', '#0F1E4A')

const DAY_SEEDS = {
  ...seeds('#E9EEF3', '#1B2433', '#141C2E', '#D3DBE3', '#5E6A7B', '#B4233F', '#F4F7FA'),
  status_bar_bg: '#E6ECF1'
}

// Black is painted in the Slate palette (apps/shared/src/theme-presets.ts, `slate`).
const BLACK_SEEDS = seeds('#0D1117', '#C9D1D9', '#58A6FF', '#30363D', '#8B949E', '#CF4848', '#1C2128')
const INK_SEEDS = seeds('#FFFFFF', '#141416', '#141416', '#E4E4E7', '#5F6168', '#B4233F', '#F7F7F8')

function palette(name: string, colors: Seeds): DesktopThemeColors {
  const theme = skinToDesktopTheme({ name, colors })

  if (!theme) {
    throw new Error(`Altitude ${name} palette has no usable colours`)
  }

  return theme.colors
}

const typography: Partial<DesktopThemeTypography> = {
  fontSans: `"Inter", ${THAI_SANS_FALLBACK}, system-ui, sans-serif, ${EMOJI_FALLBACK}`,
  fontUrl: '',
  lineHeight: '1.5',
  letterSpacing: '0'
}

export const altitudeTheme: DesktopTheme = {
  name: 'altitude',
  label: 'Altitude',
  description: 'Night: violet sky, navy panels, cruising blue. Day: calm grey-blue, ink accent.',
  colors: palette('altitude-day', DAY_SEEDS),
  darkColors: palette('altitude', NIGHT_SEEDS),
  typography,
  customCSS: `${rules}\n${night}\n${day}`
}

const blackPalette = palette('altitude-black', BLACK_SEEDS)

export const altitudeBlackTheme: DesktopTheme = {
  name: 'altitude-black',
  label: 'Altitude · Slate',
  description: "Slate's cool blue-grey darks; Slate blue for live work.",
  colors: blackPalette,
  darkColors: blackPalette,
  typography,
  customCSS: `${rules}\n${black}`
}

const inkPalette = palette('altitude-ink', INK_SEEDS)

export const altitudeInkTheme: DesktopTheme = {
  name: 'altitude-ink',
  label: 'Altitude · Ink',
  description: 'Slate side panels on a white page.',
  colors: inkPalette,
  darkColors: inkPalette,
  typography,
  customCSS: `${rules}\n${ink}`
}

/** The Altitude themes, by name; their CSS styles only the redesigned shell. */
export const ALTITUDE_THEMES: Record<string, DesktopTheme> = {
  [altitudeTheme.name]: altitudeTheme,
  [altitudeBlackTheme.name]: altitudeBlackTheme,
  [altitudeInkTheme.name]: altitudeInkTheme
}
