import { useStore } from '@nanostores/react'
import { type RefObject, useCallback, useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { NEW_CHAT_ROUTE } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { KbdCombo } from '@/components/ui/kbd'
import { SearchField } from '@/components/ui/search-field'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { ChevronDown, Pencil, Search } from '@/lib/icons'
import { useStoreSelector } from '@/lib/use-session-slice'
import { recordAction } from '@/store/desktop-metrics'
import { recordIaAction } from '@/store/ia-metrics'
import { $bindings, bindingsFor } from '@/store/keybinds'
import { SESSION_SEARCH_FOCUS_EVENT } from '@/store/layout'
import { $unreadFinishedSessionIds, markAllSessionsRead } from '@/store/session'
import { ackAllSessionsRead } from '@/store/session-unread'
import { requestSimplifiedNewSession } from '@/store/simplified-new-session'
import { $themeCompactSidebarHead } from '@/store/theme-switches'

import { PortalFilterMenu } from './portal-filter-menu'

interface PortalSidebarSearch {
  open: boolean
  id: string
  inputRef: RefObject<HTMLInputElement | null>
  toggleRef: RefObject<HTMLButtonElement | null>
  reveal: () => void
  close: () => void
}

/** Search lives behind the header's button (16292:15507): the button, the session-search shortcut
 *  and the command palette all bring the field out with focus in it; putting it away ends the search
 *  so the list returns whole. */
export function usePortalSidebarSearch(setQuery: (query: string) => void): PortalSidebarSearch {
  const inputRef = useRef<HTMLInputElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const [focusRequest, setFocusRequest] = useState(0)

  const reveal = useCallback(() => {
    setOpen(true)
    setFocusRequest(request => request + 1)
  }, [])

  useEffect(() => {
    if (focusRequest) {
      inputRef.current?.focus({ preventScroll: true })
    }
  }, [focusRequest])

  useEffect(() => {
    window.addEventListener(SESSION_SEARCH_FOCUS_EVENT, reveal)

    return () => window.removeEventListener(SESSION_SEARCH_FOCUS_EVENT, reveal)
  }, [reveal])

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  return { open, id, inputRef, toggleRef, reveal, close }
}

/** The chats column header (HADESK-265): "Chats" heading (brand lives in the Global Nav Sidebar),
 *  with filter & search controls at the end. */
export function PortalSidebarHead({ search }: { search: PortalSidebarSearch }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const hasUnread = useStoreSelector($unreadFinishedSessionIds, ids => ids.length > 0)
  const compact = useStore($themeCompactSidebarHead)

  const markAllRead = () => {
    markAllSessionsRead()
    ackAllSessionsRead()
  }

  const searchToggle = (
    <Tip label={t.sidebar.searchAria}>
      <Button
        aria-controls={search.open ? search.id : undefined}
        aria-expanded={search.open}
        aria-label={t.sidebar.searchAria}
        className="portal-sidebar-search-toggle"
        onClick={() => (search.open ? search.close() : search.reveal())}
        ref={search.toggleRef}
        size="icon"
        variant="ghost"
      >
        <Search aria-hidden />
      </Button>
    </Tip>
  )

  // The compact header (`--portal-sidebar-compact-head`): the heading opens the sort & filter menu
  // (Mark all as read at its top), New chat and search sit beside it as icons.
  if (compact) {
    return (
      <div className="portal-sidebar-head" data-compact="">
        <PortalFilterMenu
          leading={
            hasUnread ? (
              <DropdownMenuItem onSelect={markAllRead}>
                <Codicon aria-hidden className="text-muted-foreground" name="check-all" size="0.8125rem" />
                {t.sidebar.markAllRead}
              </DropdownMenuItem>
            ) : null
          }
          trigger={
            <Button
              aria-label={`${t.simplifiedAgents.chats}: ${t.sidebar.filter.filters}`}
              className="portal-sidebar-brand portal-sidebar-title-menu"
              type="button"
              variant="ghost"
            >
              <span className="portal-sidebar-wordmark">{t.simplifiedAgents.chats}</span>
              <ChevronDown aria-hidden className="portal-section-chevron" />
            </Button>
          }
        />
        <div className="flex shrink-0 items-center gap-1">
          {searchToggle}
          <Tip label={t.sidebar.nav['new-session']}>
            <Button
              aria-label={t.sidebar.nav['new-session']}
              className="portal-sidebar-search-toggle portal-sidebar-new-chat"
              data-slot="portal-sidebar-new-chat"
              onClick={() => {
                recordAction('session.new', 'click')
                recordIaAction('ia.new_session.sidebar')

                // A New-chat row with nothing to start yet (its roster still loading) hands it back:
                // a plain new chat, as the command palette's New chat opens.
                if (!requestSimplifiedNewSession()) {
                  void navigate(NEW_CHAT_ROUTE)
                }
              }}
              size="icon"
              variant="ghost"
            >
              <Pencil aria-hidden />
            </Button>
          </Tip>
        </div>
      </div>
    )
  }

  return (
    <div className="portal-sidebar-head">
      <div className="portal-sidebar-brand">
        <span className="portal-sidebar-wordmark">{t.simplifiedAgents.chats}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {hasUnread ? (
          <Tip label={t.sidebar.markAllRead}>
            <Button
              aria-label={t.sidebar.markAllRead}
              className="portal-sidebar-search-toggle"
              onClick={markAllRead}
              size="icon"
              variant="ghost"
            >
              <Codicon aria-hidden name="check-all" size="1rem" />
            </Button>
          </Tip>
        ) : null}
        <PortalFilterMenu />
        {searchToggle}
      </div>
    </div>
  )
}

interface PortalSidebarSearchFieldProps {
  search: PortalSidebarSearch
  query: string
  pending: boolean
  onChange: (query: string) => void
}

/** The field the header's button brings out: New chat's row — its slot on the rim instead of the
 *  fill — the shortcut's keycaps at its end while it rests. Held in New chat's own place, so the
 *  sections under it never move when it comes out or goes away. Escape on an empty field puts it
 *  away, back on its button. */
export function PortalSidebarSearchField({ search, query, pending, onChange }: PortalSidebarSearchFieldProps) {
  const { t } = useI18n()
  const bindings = useStore($bindings)
  // The keycaps name the shortcut while the field rests; typing hands the end of the row to Clear.
  const shortcut = query ? undefined : bindingsFor('session.focusSearch', bindings)[0]

  return (
    <div className="portal-sidebar-search-row" id={search.id}>
      <SearchField
        aria-label={t.sidebar.searchAria}
        containerClassName="portal-sidebar-search"
        escapeClears
        inputRef={search.inputRef}
        loading={pending}
        onChange={onChange}
        onFocus={() => recordIaAction('ia.search.opened')}
        onKeyDown={event => {
          if (event.key === 'Escape' && !query) {
            event.preventDefault()
            search.close()
            search.toggleRef.current?.focus()
          }
        }}
        placeholder={t.sidebar.searchPlaceholder}
        trailingAction={
          shortcut && <KbdCombo aria-hidden className="portal-kbd" combo={shortcut} data-slot="session-search-shortcut" />
        }
        value={query}
      />
    </div>
  )
}
