import { useStore } from '@nanostores/react'
import { useRef } from 'react'

import { useStoreSelector } from '@/lib/use-session-slice'
import { $sessionTiles, isWatchTile } from '@/store/session-states'
import { isWatchWindow } from '@/store/windows'

import type { DragKind } from './hooks/use-file-drop-zone'
import { useSessionView } from './session-view'
import { composerStaysMounted } from './thread-loading'

/** Does this surface spectate a run driven elsewhere: a watch window, or a watch tab (a subagent's
 *  chat opened from the sidebar)? Such a surface has no composer and a read-only transcript. */
export function useWatchSurface(): boolean {
  const storedId = useStore(useSessionView().$storedId)
  const watchTab = useStoreSelector($sessionTiles, tiles => isWatchTile(storedId, tiles))

  return isWatchWindow() || watchTab
}

interface ShowChatBarOptions {
  loadingSession: boolean
  resumeExhausted: boolean
  routedSessionId: null | string
  routedSessionView: boolean
}

// Hide the composer in the exhausted error state too: there's no live runtime
// to send to until a retry rebinds one. Watch windows are pure spectators of a
// subagent run driven elsewhere — no composer, transcript is read-only.
//
// Once this route has rendered with its composer, a later transient loader
// (periodic list/status refresh, hydrate through an empty frame) must not
// unmount it again — see composerStaysMounted (#117375).
export function useShowChatBar({
  loadingSession,
  resumeExhausted,
  routedSessionId,
  routedSessionView
}: ShowChatBarOptions): boolean {
  const settledRoutedSessionRef = useRef<null | string>(null)
  const watching = useWatchSurface()

  if (!loadingSession && routedSessionView) {
    settledRoutedSessionRef.current = routedSessionId
  } else if (!routedSessionView) {
    settledRoutedSessionRef.current = null
  }

  return composerStaysMounted({
    hideComposer: resumeExhausted || watching,
    loadingSession,
    routedSessionId,
    settledRoutedSessionId: settledRoutedSessionRef.current
  })
}

// While a session drag targets one of the surface's EDGES or a tab strip, the
// zone overlay/caret owns the visual — the link overlay stands down.
export function dropOverlayKind(dragKind: DragKind, sessionDragging: boolean, sessionEdgeHover: boolean): DragKind {
  return dragKind === 'files' ? 'files' : sessionDragging && !sessionEdgeHover ? 'session' : null
}
