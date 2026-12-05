import { useStore } from '@nanostores/react'
import { useEffect } from 'react'

import { KbdCombo } from '@/components/ui/kbd'
import { useI18n } from '@/i18n'
import { sessionTitle } from '@/lib/chat-runtime'
import { Search } from '@/lib/icons'
import { openCommandPalette } from '@/store/command-palette'
import { $bindings, bindingsFor } from '@/store/keybinds'
import { $profiles, profileLabel } from '@/store/profile'
import { $sessions, knownSessionOwner, sessionMatchesStoredId } from '@/store/session'
import { $focusedStoredSessionId } from '@/store/session-focus'
import { $themeTitleBandHeight } from '@/store/theme-switches'

/** Last path segment of a folder path, for either separator. */
function folderName(path: null | string | undefined): string {
  return path?.replace(/[\\/]+$/, '').split(/[\\/]/).pop() ?? ''
}

/**
 * Where the focused chat lives, for the title band: its agent, then its project (the git repo, else
 * the folder it runs in), else its title. Empty when no chat is focused.
 */
export function titleBandTrail(
  sessions: readonly Parameters<typeof sessionTitle>[0][],
  profiles: readonly { display_name?: string; name: string }[],
  storedSessionId: null | string
): { agent: string; place: string } | null {
  if (!storedSessionId) {
    return null
  }

  const session = sessions.find(candidate => sessionMatchesStoredId(candidate, storedSessionId))

  if (!session) {
    return null
  }

  const owner = knownSessionOwner(sessions, storedSessionId)
  const profileName = (typeof owner === 'object' && owner?.profile) || session.profile?.trim() || 'default'
  const profile = profiles.find(candidate => candidate.name === profileName) ?? { name: profileName }
  const place = folderName(session.git_repo_root) || folderName(session.cwd) || sessionTitle(session)

  return { agent: profileLabel(profile), place }
}

/**
 * A band across the top of the window, above the rail and the panels: where the focused chat lives on
 * the left and a command search in the middle; the window's own controls sit at its right end. The
 * Portal look keeps it hidden (portal-shell.css) and a theme opts in by showing
 * `[data-slot='portal-title-band']` (the Altitude themes do). The band drags the window.
 */
export function PortalTitleBand() {
  const bandHeight = useStore($themeTitleBandHeight)

  // The native window controls sit in the band, so their height follows the theme's band height.
  useEffect(() => {
    window.hermesDesktop?.setTitleBarBand?.({ height: bandHeight })
  }, [bandHeight])

  const { t } = useI18n()
  const sessions = useStore($sessions)
  const profiles = useStore($profiles)
  const focused = useStore($focusedStoredSessionId)
  const bindings = useStore($bindings)
  const shortcut = bindingsFor('nav.commandPalette', bindings)[0]
  const trail = titleBandTrail(sessions, profiles, focused)

  return (
    <div className="portal-title-band" data-slot="portal-title-band" data-window-drag="">
      <div className="portal-title-band-trail">
        {trail && (
          <>
            <span className="portal-title-band-agent">{trail.agent}</span>
            <span className="portal-title-band-place">{trail.place}</span>
          </>
        )}
      </div>
      <button
        aria-label={t.commandCenter.paletteTitle}
        className="portal-title-band-search"
        data-slot="portal-title-band-search"
        onClick={() => openCommandPalette()}
        type="button"
      >
        <Search aria-hidden className="portal-title-band-search-icon" />
        <span className="portal-title-band-search-label">{t.commandCenter.searchPlaceholder}</span>
        {shortcut && <KbdCombo aria-hidden className="portal-kbd" combo={shortcut} />}
      </button>
    </div>
  )
}
