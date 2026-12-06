import { useStore } from '@nanostores/react'
import type { ReactNode } from 'react'

import { sessionDotClassName } from '@/app/chat/session-status-dot'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import {
  $sidebarOrdering,
  $sidebarShowArchived,
  $sidebarStatusFilter,
  setSidebarOrdering,
  setSidebarShowArchived,
  type SidebarOrdering,
  toggleSidebarStatusFilter
} from '@/store/layout'
import type { SessionStatusBucket } from '@/store/session-dot-state'
import { $sessionsHaveCost } from '@/store/sidebar-archive'

import { effectivePortalOrdering, isPortalFilterViewCustomized } from './portal-session-filter'

interface FilterOption<T extends string = string> {
  dot?: string
  icon?: string
  id: T
  label: string
}

const keepOpen = (event: Event) => event.preventDefault()

function OptionGlyph({ option }: { option: FilterOption }) {
  if (option.dot) {
    // data-status names the state, so a theme can colour the dot as it colours the chats' own marks.
    return <span aria-hidden className={cn('shrink-0', option.dot)} data-status={option.id} />
  }

  return option.icon ? <Codicon aria-hidden className="text-muted-foreground" name={option.icon} size="0.8125rem" /> : null
}

/** Reset only the filter & sort options surfaced in the redesigned sidebar (preserving Classic manual drag order). */
export function resetPortalSidebarFilters(): void {
  $sidebarStatusFilter.set([])
  setSidebarShowArchived(false)

  if (effectivePortalOrdering($sidebarOrdering.get()) !== 'updated') {
    setSidebarOrdering('updated')
  }
}

interface PortalFilterMenuProps {
  /** The element that opens the menu, in place of the filter icon button (it must forward a ref). */
  trigger?: ReactNode
  /** Items above the menu's own, set off by a separator (e.g. Mark all as read). */
  leading?: ReactNode
}

/** Redesign sidebar filter & sort menu (HADESK-247): reuses the shared sidebar sort/status/archived
 *  stores and localized copy so choices stay consistent across Classic and Redesign. */
export function PortalFilterMenu({ trigger, leading }: PortalFilterMenuProps = {}) {
  const { t } = useI18n()
  const f = t.sidebar.filter
  const ordering = effectivePortalOrdering(useStore($sidebarOrdering))
  const statusFilter = useStore($sidebarStatusFilter)
  const showArchived = useStore($sidebarShowArchived)
  const hasCost = useStore($sessionsHaveCost)
  const customized = isPortalFilterViewCustomized(statusFilter, showArchived, ordering)

  const orderings: FilterOption<SidebarOrdering>[] = [
    { icon: 'clock', id: 'updated', label: f.updated },
    { icon: 'add', id: 'created', label: f.created },
    { icon: 'pulse', id: 'status', label: f.status },
    { icon: 'symbol-numeric', id: 'tokens', label: f.tokens },
    ...(hasCost || ordering === 'cost' ? [{ icon: 'credit-card', id: 'cost' as const, label: f.cost }] : [])
  ]
  const statuses: FilterOption<SessionStatusBucket>[] = [
    { dot: sessionDotClassName('needs-input'), id: 'needs-input', label: f.needsInput },
    { dot: sessionDotClassName('working'), id: 'working', label: f.working },
    { dot: sessionDotClassName('unread'), id: 'unread', label: f.unread },
    { dot: sessionDotClassName('draft'), id: 'draft', label: f.draft },
    { dot: cn(sessionDotClassName('idle'), 'bg-muted-foreground'), id: 'idle', label: f.idle }
  ]

  return (
    <DropdownMenu>
      {trigger ? (
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      ) : (
        <Tip label={f.filters}>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={f.filters}
              className="portal-sidebar-search-toggle"
              data-active={customized ? 'true' : undefined}
              data-slot="portal-sidebar-filter-toggle"
              size="icon"
              type="button"
              variant="ghost"
            >
              <Codicon aria-hidden name="list-filter" size="1rem" />
            </Button>
          </DropdownMenuTrigger>
        </Tip>
      )}

      <DropdownMenuContent align={trigger ? 'start' : 'end'} className="min-w-52">
        {leading ? (
          <>
            <DropdownMenuGroup>{leading}</DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuGroup>
          <DropdownMenuLabel>{f.ordering}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            onValueChange={value => setSidebarOrdering(value as SidebarOrdering)}
            value={ordering}
          >
            {orderings.map(option => (
              <DropdownMenuRadioItem key={option.id} onSelect={keepOpen} value={option.id}>
                <OptionGlyph option={option} />
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel>{f.status}</DropdownMenuLabel>
          {statuses.map(option => (
            <DropdownMenuCheckboxItem
              checked={statusFilter.includes(option.id)}
              key={option.id}
              onSelect={event => {
                keepOpen(event)
                toggleSidebarStatusFilter(option.id)
              }}
            >
              <OptionGlyph option={option} />
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuCheckboxItem
            checked={showArchived}
            onSelect={event => {
              keepOpen(event)
              setSidebarShowArchived(!showArchived)
            }}
          >
            <Codicon aria-hidden className="text-muted-foreground" name="archive" size="0.8125rem" />
            {f.archived}
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>

        {customized ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={resetPortalSidebarFilters}>{f.resetToDefaults}</DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The statuses the compact sidebar header offers as chips (`--portal-sidebar-compact-head`). */
export const PORTAL_STATUS_CHIPS: readonly SessionStatusBucket[] = ['working', 'needs-input', 'unread']

/** The compact header's status chips: each toggles its status in the shared filter, as the menu's
 *  Status items do, so the two never disagree; none pressed shows every chat. */
export function PortalStatusChips() {
  const { t } = useI18n()
  const f = t.sidebar.filter
  const statusFilter = useStore($sidebarStatusFilter)
  const labels: Record<string, string> = { 'needs-input': f.needsInput, unread: f.unread, working: f.working }

  return (
    <div aria-label={f.status} className="portal-status-chips" data-slot="portal-status-chips" role="group">
      {PORTAL_STATUS_CHIPS.map(id => (
        <button
          aria-pressed={statusFilter.includes(id)}
          className="portal-status-chip"
          data-status={id}
          key={id}
          onClick={() => toggleSidebarStatusFilter(id)}
          type="button"
        >
          <span aria-hidden className={cn('shrink-0', sessionDotClassName(id))} />
          {labels[id]}
        </button>
      ))}
    </div>
  )
}

/** The bar naming a customised view. `omitStatuses`: statuses something on screen already shows as
 *  pressed (the compact header's chips), left out so the bar does not repeat them. */
export function PortalActiveFilterBar({ omitStatuses = [] }: { omitStatuses?: readonly SessionStatusBucket[] } = {}) {
  const { t } = useI18n()
  const f = t.sidebar.filter
  const ordering = effectivePortalOrdering(useStore($sidebarOrdering))
  const statusFilter = useStore($sidebarStatusFilter)
  const showArchived = useStore($sidebarShowArchived)

  const shownStatuses = statusFilter.filter(status => !omitStatuses.includes(status))

  if (!isPortalFilterViewCustomized(shownStatuses, showArchived, ordering)) {
    return null
  }

  const orderLabels: Record<SidebarOrdering, string> = {
    cost: f.cost,
    created: f.created,
    manual: f.manual,
    status: f.status,
    tokens: f.tokens,
    updated: f.updated
  }

  const statusLabels: Record<SessionStatusBucket, string> = {
    draft: f.draft,
    idle: f.idle,
    'needs-input': f.needsInput,
    unread: f.unread,
    working: f.working
  }

  const parts: string[] = []

  if (showArchived) {
    parts.push(f.archived)
  }

  for (const status of shownStatuses) {
    parts.push(statusLabels[status])
  }

  if (ordering !== 'updated') {
    parts.push(`${f.ordering}: ${orderLabels[ordering]}`)
  }

  return (
    <div className="portal-sidebar-filter-bar" data-slot="portal-sidebar-filter-bar" role="status">
      <span className="portal-sidebar-filter-summary">{parts.join(' · ')}</span>
      <Button
        className="portal-sidebar-filter-reset"
        onClick={resetPortalSidebarFilters}
        size="xs"
        type="button"
        variant="ghost"
      >
        {f.resetToDefaults}
      </Button>
    </div>
  )
}
