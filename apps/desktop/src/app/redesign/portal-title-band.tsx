import { useStore } from '@nanostores/react'
import { type ReactNode, useEffect } from 'react'
import { useNavigate } from 'react-router'

import { SessionActionsMenu } from '@/app/chat/sidebar/session-actions-menu'
import { useNewSessionCopy } from '@/app/chat/sidebar/simplified-new-session-copy'
import { startSimplifiedAgentSession } from '@/app/chat/sidebar/simplified-new-session-model'
import { useSimplifiedAgents } from '@/app/chat/sidebar/use-simplified-agents'
import { $developerToolShown, toggleDeveloperToolPanel } from '@/app/redesign/developer-tool-panel'
import { toggleTerminalPane } from '@/app/right-sidebar/terminal/reveal-focus'
import { $workspaceIsPage, COMMAND_CENTER_ROUTE } from '@/app/routes'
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
import { ChevronDown, Search } from '@/lib/icons'
import { openCommandPalette } from '@/store/command-palette'
import { recordAction } from '@/store/desktop-metrics'
import { $bindings, bindingsFor } from '@/store/keybinds'
import { $pinnedSessionIds, pinSession, unpinSession } from '@/store/layout'
import { $profiles, profileLabel } from '@/store/profile'
import { $sessions, knownSessionOwner, sessionMatchesStoredId, sessionPinId } from '@/store/session'
import { $focusedStoredSessionId } from '@/store/session-focus'
import { requestSimplifiedNewSession } from '@/store/simplified-new-session'
import { $themeTitleBandHeight } from '@/store/theme-switches'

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
      <div className="portal-title-band-lead">
        <PortalBandHistory />
        <div className="portal-title-band-trail">
          {trail && focused && <PortalBandTrail agent={trail.agent} sessionId={focused} />}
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

/** Where the focused chat lives, as two menus: its agent (start a new chat with any agent) and its
 *  title (the chat's own actions: rename, pin, and the rest of the sidebar row's menu). */
function PortalBandTrail({ agent, sessionId }: { agent: string; sessionId: string }) {
  const c = useNewSessionCopy()
  const sessions = useStore($sessions)
  const pinned = useStore($pinnedSessionIds)
  const { agents } = useSimplifiedAgents(sessions)
  const session = sessions.find(candidate => sessionMatchesStoredId(candidate, sessionId))

  if (!session) {
    return null
  }

  const title = sessionTitle(session)
  const pinId = sessionPinId(session)
  const isPinned = pinned.includes(pinId)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button aria-label={`${c.newSessionIn}: ${agent}`} className="portal-title-band-crumb" data-slot="portal-title-band-agent" type="button">
            <span className="portal-title-band-agent">{agent}</span>
            <ChevronDown aria-hidden className="portal-title-band-chevron" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-52">
          <DropdownMenuLabel>{c.newSessionIn}</DropdownMenuLabel>
          {agents.map(item => (
            <DropdownMenuItem key={item.id} onSelect={() => startSimplifiedAgentSession(item)}>
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <span aria-hidden className="portal-title-band-sep">
        /
      </span>
      <SessionActionsMenu
        align="start"
        onPin={() => (isPinned ? unpinSession(pinId) : pinSession(pinId))}
        pinned={isPinned}
        profile={session.profile}
        sessionId={sessionId}
        sideOffset={8}
        title={title}
      >
        <button className="portal-title-band-crumb" data-slot="portal-title-band-title" type="button">
          <span className="portal-title-band-place">{title}</span>
          <ChevronDown aria-hidden className="portal-title-band-chevron" />
        </button>
      </SessionActionsMenu>
    </>
  )
}

/** New chat, the terminal, Command Center and the side panel, one click each from anywhere. */
function PortalBandTools() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const panelShown = useStore($developerToolShown)
  const label = t.keybinds.actions

  return (
    <div className="portal-title-band-group">
      <BandButton
        label={t.sidebar.nav['new-session']}
        onClick={() => {
          recordAction('session.new', 'click')
          requestSimplifiedNewSession()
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
      <BandButton
        active={panelShown}
        label={panelShown ? t.titlebar.hideRightSidebar : t.titlebar.showRightSidebar}
        onClick={() => void toggleDeveloperToolPanel()}
      >
        <Codicon aria-hidden name="layout-sidebar-right" />
      </BandButton>
    </div>
  )
}
