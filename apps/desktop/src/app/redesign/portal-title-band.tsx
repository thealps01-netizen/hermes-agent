import { useStore } from '@nanostores/react'
import { type ReactNode, useEffect } from 'react'
import { useNavigate } from 'react-router'

import { useNewSessionCopy } from '@/app/chat/sidebar/simplified-new-session-copy'
import { startSimplifiedAgentSession } from '@/app/chat/sidebar/simplified-new-session-model'
import { useSimplifiedAgents } from '@/app/chat/sidebar/use-simplified-agents'
import { toggleTerminalPane } from '@/app/right-sidebar/terminal/reveal-focus'
import { $workspaceIsPage, COMMAND_CENTER_ROUTE, NEW_CHAT_ROUTE } from '@/app/routes'
import { $historyPosition, canGoBack, canGoForward, goBack, historyForward } from '@/app/shell/history-position'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { KbdCombo } from '@/components/ui/kbd'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { sessionTitle } from '@/lib/chat-runtime'
import { ChevronDown, Plus, Search } from '@/lib/icons'
import { openCommandPalette } from '@/store/command-palette'
import { recordAction } from '@/store/desktop-metrics'
import { $bindings, bindingsFor } from '@/store/keybinds'
import { $profiles, profileLabel } from '@/store/profile'
import { $sessions, knownSessionOwner, sessionMatchesStoredId } from '@/store/session'
import { $focusedStoredSessionId } from '@/store/session-focus'
import { requestSimplifiedNewSession } from '@/store/simplified-new-session'
import { $themeTitleBand, $themeTitleBandHeight } from '@/store/theme-switches'

import { PortalBandLive } from './portal-band-live'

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
 * the left and a command search in the middle; the window's own controls sit at its right end. A
 * theme opts in with `--portal-title-band: on` and shows `[data-slot='portal-title-band']` (the
 * Altitude themes do); off, only the native-controls sync below stays mounted. The band drags the
 * window.
 */
export function PortalTitleBand() {
  const on = useStore($themeTitleBand)
  const bandHeight = useStore($themeTitleBandHeight)

  // The native window controls sit in the band, so their height follows the theme's band height
  // (null, the shell's own, when the band is off).
  useEffect(() => {
    window.hermesDesktop?.setTitleBarBand?.({ height: bandHeight })
  }, [bandHeight])

  return on ? <PortalTitleBandContent /> : null
}

function PortalTitleBandContent() {
  const { t } = useI18n()
  const sessions = useStore($sessions)
  const profiles = useStore($profiles)
  const focused = useStore($focusedStoredSessionId)
  const bindings = useStore($bindings)
  const shortcut = bindingsFor('nav.commandPalette', bindings)[0]
  const trail = titleBandTrail(sessions, profiles, focused)

  return (
    <div className="portal-title-band" data-slot="portal-title-band" data-window-drag="">
      <div className="portal-title-band-lead">
        <PortalBandHistory />
        <div className="portal-title-band-trail">
          {trail && <PortalBandAgent agent={trail.agent} />}
        </div>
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
      <div className="portal-title-band-end">
        <PortalBandLive />
        <PortalBandTools />
      </div>
    </div>
  )
}

function BandButton({
  active,
  children,
  disabled,
  label,
  onClick
}: {
  active?: boolean
  children: ReactNode
  disabled?: boolean
  label: string
  onClick: () => void
}) {
  return (
    <Tip label={label}>
      <button
        aria-label={label}
        aria-pressed={active}
        className="portal-title-band-button"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        {children}
      </button>
    </Tip>
  )
}

/** Back and Forward through the window's own history (as the classic titlebar's). */
function PortalBandHistory() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const position = useStore($historyPosition)
  const workspacePage = useStore($workspaceIsPage)

  return (
    <div className="portal-title-band-group">
      <BandButton disabled={!canGoBack(position) && !workspacePage} label={t.common.back} onClick={() => goBack(navigate)}>
        <Codicon aria-hidden name="arrow-left" />
      </BandButton>
      <BandButton disabled={!canGoForward(position)} label={t.preview.web.goForward} onClick={historyForward}>
        <Codicon aria-hidden name="arrow-right" />
      </BandButton>
    </div>
  )
}

/** The focused chat's agent, as a menu that starts a new chat with any agent. The chat's own title is
 *  not repeated here: the open tab under the band shows it, and its menu is the sidebar row's. */
function PortalBandAgent({ agent }: { agent: string }) {
  const c = useNewSessionCopy()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button aria-label={`${c.newSessionIn}: ${agent}`} className="portal-title-band-crumb" data-slot="portal-title-band-agent" type="button">
          {/* The plus says what the menu does (a new chat in an agent); the name alone read as where you are. */}
          <Plus aria-hidden className="portal-title-band-chevron" />
          <span className="portal-title-band-agent">{agent}</span>
          <ChevronDown aria-hidden className="portal-title-band-chevron" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        <DropdownMenuLabel>{c.newSessionIn}</DropdownMenuLabel>
        <PortalBandAgentItems />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The menu's agents, worked out only while the menu is open (its content mounts then). */
function PortalBandAgentItems() {
  const sessions = useStore($sessions)
  const { agents } = useSimplifiedAgents(sessions)

  return agents.map(item => (
    <DropdownMenuItem key={item.id} onSelect={() => startSimplifiedAgentSession(item)}>
      {item.label}
    </DropdownMenuItem>
  ))
}

/** New chat, the terminal and Command Center, one click each from anywhere. The side panel's toggle is
 *  not repeated: the tab strip carries it. */
function PortalBandTools() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const label = t.keybinds.actions

  return (
    <div className="portal-title-band-group">
      <BandButton
        label={t.sidebar.nav['new-session']}
        onClick={() => {
          recordAction('session.new', 'click')

          // No sidebar row to claim it (the chats column folded or not mounted): a plain new chat,
          // as the command palette's New chat opens.
          if (!requestSimplifiedNewSession()) {
            void navigate(NEW_CHAT_ROUTE)
          }
        }}
      >
        <Codicon aria-hidden name="edit" />
      </BandButton>
      <BandButton label={label['view.showTerminal']} onClick={toggleTerminalPane}>
        <Codicon aria-hidden name="terminal" />
      </BandButton>
      <BandButton label={label['nav.commandCenter']} onClick={() => void navigate(COMMAND_CENTER_ROUTE)}>
        <Codicon aria-hidden name="dashboard" />
      </BandButton>
    </div>
  )
}
