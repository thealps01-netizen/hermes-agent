import { useStore } from '@nanostores/react'
import { atom, type ReadableAtom } from 'nanostores'

/**
 * Leaf seam for the shell presentation, read by low-level modules — the icon layer in
 * `@/lib/icons`, `Codicon`, and the i18n catalog resolver — that 200+ files import. Importing
 * `shell-variant` from there would pull the app stores into every importer and cycle back through
 * i18n, so this module imports nothing but nanostores. `shell-variant.ts` provides `$portalShell`
 * here when it loads (at boot, before the first render); the reference is stored, not subscribed,
 * so nothing evaluates at import.
 */
let source: ReadableAtom<boolean> = atom(false)

export function providePortalPresentation(store: ReadableAtom<boolean>): void {
  source = store
}

/** The root error boundary's way back to classic, provided by `shell-variant`: the boundary must
 *  not import the app stores whose failure it reports (and lives in chunks that never load them). */
let recoverToClassic: null | (() => void) = null

export function provideClassicRecovery(recover: () => void): void {
  recoverToClassic = recover
}

export function requestClassicRecovery(): void {
  recoverToClassic?.()
}

export function usePortalPresentation(): boolean {
  return useStore(source)
}

/** The theme's ask for the classic icon set in the portal shell (`--portal-classic-icons`), provided
 *  by `shell-variant` from `theme-switches` at boot, the same way as the presentation above. */
let classicIcons: ReadableAtom<boolean> = atom(false)

export function provideClassicIcons(store: ReadableAtom<boolean>): void {
  classicIcons = store
}

/** Whether the icon layer draws the Pixelarticons set: under the portal shell, unless the theme asks
 *  for the classic set (Tabler and the codicon font) instead. */
export function usePixelIcons(): boolean {
  const portal = useStore(source)
  const classic = useStore(classicIcons)

  return portal && !classic
}

/** The portal shell with the theme's classic set: tool rows draw line glyphs (the codicon font), not
 *  the classic shell's filled ones, so they match the thin-line icons around them. */
export function useLineToolIcons(): boolean {
  const portal = useStore(source)
  const classic = useStore(classicIcons)

  return portal && classic
}

/** The current value, for code outside React (the runtime translator). */
export function portalPresentation(): boolean {
  return source.get()
}
