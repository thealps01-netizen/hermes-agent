import { REASONING_EFFORTS } from '@hermes/shared'
import type { CSSProperties } from 'react'

import { PortalTypeLabel } from '@/app/chat/sidebar/portal/portal-type-label'
import { normalize } from '@/lib/text'
import { usePortalShell } from '@/store/shell-variant'

/** A composer pill's text that, in Portal, erases letter by letter and types the new value in when it
 *  changes, the same Type transition (and the same reduced-motion jump) the sidebar's status labels
 *  use. Classic renders the text as it always has. Decorative: the pill's aria-label names it. */
export function PortalSwapText({ slotKey, text }: { slotKey: string; text: string }) {
  if (!usePortalShell()) {
    return <>{text}</>
  }

  return (
    <PortalTypeLabel
      align="start"
      className="portal-composer-swap"
      segments={[{ text, tone: 'primary' }]}
      slotKey={slotKey}
    />
  )
}

/** How many rungs of the effort ladder light for a level: its place in the shared effort scale
 *  (minimal = 1 … ultra = all), none for "off" or a value the scale does not know. */
export function effortLadderLevel(effort: string): number {
  return (REASONING_EFFORTS as readonly string[]).indexOf(normalize(effort)) + 1
}

/** Rising bars beside the effort pill's label, one per step of the shared scale, lit up to the
 *  level the route actually sends. Portal only; decorative (the pill's aria-label says the level). */
export function EffortLadder({ effort }: { effort: string }) {
  const portal = usePortalShell()

  if (!portal) {
    return null
  }

  const level = effortLadderLevel(effort)
  const steps = REASONING_EFFORTS.length

  return (
    <span aria-hidden="true" className="portal-effort-ladder" data-level={level} data-slot="effort-ladder">
      {REASONING_EFFORTS.map((step, index) => (
        <span
          data-on={index < level || undefined}
          key={step}
          style={{ '--rung': index, '--rungs': steps } as CSSProperties}
        />
      ))}
    </span>
  )
}
