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
 * `--portal-run-trace: on` — each response renders as one trace card (components/assistant-ui/thread/
 * turn-trace.tsx) and its tool runs stay open instead of folding into the one-line ticker, so a theme
 * can draw the turn's steps on a lane. Re-read on every theme repaint.
 */
export const $themeRunTrace = atom(false)

onMount($themeRunTrace, () => {
  const read = () => $themeRunTrace.set(readThemeSwitch('--portal-run-trace'))

  read()

  return onThemeRepaint(read)
})

/**
 * `--portal-routine-peek: on` — the Overview pane's routines show their state as a dot and when they run
 * next, and a click opens the routine's details beside its row (app/redesign/overview-routine-peek.tsx)
 * instead of leaving the chat for the Routines page. Re-read on every theme repaint.
 */
export const $themeRoutinePeek = atom(false)

onMount($themeRoutinePeek, () => {
  const read = () => $themeRoutinePeek.set(readThemeSwitch('--portal-routine-peek'))

  read()

  return onThemeRepaint(read)
})

/**
 * `--portal-sidebar-compact-head: on` — the chats column's header carries New chat and search as icons
 * beside the heading, the heading opens the sort & filter menu, and the status filters sit under it as
 * chips; the full-width New chat row stands down (its shortcut claim stays mounted). Picking the agent
 * for a new chat stays on each agent's own + button. Re-read on every theme repaint.
 */
export const $themeCompactSidebarHead = atom(false)

onMount($themeCompactSidebarHead, () => {
  const read = () => $themeCompactSidebarHead.set(readThemeSwitch('--portal-sidebar-compact-head'))

  read()

  return onThemeRepaint(read)
})

/**
 * `--portal-classic-icons: on` — the portal shell draws the classic icon set (Tabler and the codicon
 * font) instead of its Pixelarticons twins (components/ui/pixel-icon.tsx, codicon.tsx). Re-read on
 * every theme repaint; shell-variant hands it to the icon layer's leaf (store/shell-presentation.ts).
 */
export const $themeClassicIcons = atom(false)

onMount($themeClassicIcons, () => {
  const read = () => $themeClassicIcons.set(readThemeSwitch('--portal-classic-icons'))

  read()

  return onThemeRepaint(read)
})

/**
 * `--portal-rail-customize: on` — the rail gets a "+" that opens a panel to choose which pages sit in
 * it and in what order, and each page's right-click menu gets "Remove from rail"
 * (app/chat/sidebar/rail-customize.tsx, store/rail-prefs.ts). Re-read on every theme repaint.
 */
export const $themeRailCustomize = atom(false)

onMount($themeRailCustomize, () => {
  const read = () => $themeRailCustomize.set(readThemeSwitch('--portal-rail-customize'))

  read()

  return onThemeRepaint(read)
})

/**
 * `--portal-status-corner: on` — the redesign's status bar stands down and everything it carried (the
 * readouts, the gateway, versions, plan usage) opens from a corner at the rail's foot whose dot is the
 * gateway's health (app/redesign/portal-status-bar.tsx, PortalSystemCorner). Re-read on every theme
 * repaint.
 */
export const $themeStatusCorner = atom(false)

onMount($themeStatusCorner, () => {
  const read = () => $themeStatusCorner.set(readThemeSwitch('--portal-status-corner'))

  read()

  return onThemeRepaint(read)
})

/**
 * `--portal-composer-status: on` — what belongs to the chat at hand moves into its composer's tool
 * row: the approval mode, and "Context" (a fill bar and the tokens in use) whose popover holds the
 * context breakdown, compaction, cache hits, speed and the chat timer
 * (app/redesign/portal-composer-context.tsx). The system corner keeps only what is the same in any
 * chat. Re-read on every theme repaint.
 */
export const $themeComposerStatus = atom(false)

onMount($themeComposerStatus, () => {
  const read = () => $themeComposerStatus.set(readThemeSwitch('--portal-composer-status'))

  read()

  return onThemeRepaint(read)
})

/** A theme number: a custom property a skin's customCSS sets on `:root` to a plain integer (px).
 *  Reads null outside a browser, when unset, or for anything that is not a whole number. */
export function readThemeNumber(name: string, root: Element | null = globalThis.document?.documentElement ?? null): null | number {
  if (!root) {
    return null
  }

  const raw = getComputedStyle(root).getPropertyValue(name).trim()
  const value = Number(raw)

  return raw !== '' && Number.isInteger(value) ? value : null
}

/**
 * `--portal-title-band-native: <px>` — with the title band on (`--portal-title-band: on`), the band
 * height the theme wants; main moves the native window controls to match (window-chrome-bands.ts).
 * Null while the band is off or the theme names no height, which keeps the shell's own band.
 */
export const $themeTitleBandHeight = atom<null | number>(null)

onMount($themeTitleBandHeight, () => {
  const read = () =>
    $themeTitleBandHeight.set(
      readThemeSwitch('--portal-title-band') ? readThemeNumber('--portal-title-band-native') : null
    )

  read()

  return onThemeRepaint(read)
})
