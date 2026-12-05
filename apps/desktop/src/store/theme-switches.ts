import { atom, onMount } from 'nanostores'

import { onThemeRepaint } from '@/hooks/use-theme-epoch'

/**
 * A theme switch: a custom property a skin's customCSS sets on `:root` to `on` to opt into behaviour
 * the Portal look leaves off. Reads `false` outside a browser and for any other value.
 */
export function readThemeSwitch(name: string, root: Element | null = globalThis.document?.documentElement ?? null): boolean {
  if (!root) {
    return false
  }

  return getComputedStyle(root).getPropertyValue(name).trim() === 'on'
}

/**
 * `--portal-run-trace: on` — while a turn works, its tool runs stay open as a list of steps instead of
 * folding into the one-line ticker, so a theme can draw them as a trace. Re-read on every theme repaint.
 */
export const $themeRunTrace = atom(false)

onMount($themeRunTrace, () => {
  const read = () => $themeRunTrace.set(readThemeSwitch('--portal-run-trace'))

  read()

  return onThemeRepaint(read)
})
