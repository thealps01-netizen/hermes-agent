import { atom } from 'nanostores'

/**
 * Where the composer's chat readouts render (`--portal-composer-status`): each mounted composer offers
 * a slot in its tool row, and the status surface (which owns the data, in the contrib wiring) portals
 * the readouts into the slot of the composer whose chat is focused. A composer says which chat it is
 * as its session view does: the primary view, or a tile with its stored id.
 */
export interface ComposerStatusHost {
  el: HTMLElement
  kind: 'primary' | 'tile'
  storedId: null | string
}

export const $composerStatusHosts = atom<readonly ComposerStatusHost[]>([])

export function registerComposerStatusHost(host: ComposerStatusHost): () => void {
  $composerStatusHosts.set([...$composerStatusHosts.get(), host])

  return () => $composerStatusHosts.set($composerStatusHosts.get().filter(other => other !== host))
}

/**
 * The slot for the focused chat (store/session-focus): the tile showing it when a chat tile has focus,
 * otherwise the primary view's. Null when that composer is not mounted.
 */
export function pickComposerStatusHost(
  hosts: readonly ComposerStatusHost[],
  focusedIsTile: boolean,
  focusedStoredId: null | string
): HTMLElement | null {
  const host = focusedIsTile
    ? hosts.find(candidate => candidate.kind === 'tile' && candidate.storedId === focusedStoredId)
    : hosts.find(candidate => candidate.kind === 'primary')

  return host?.el ?? null
}
