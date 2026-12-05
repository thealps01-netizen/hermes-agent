import { type AnimationEvent, useEffect, useState } from 'react'

/** How long a card keeps its leaving mark when no theme animation ends it sooner. */
export const LEAVING_MARK_FALLBACK_MS = 2000

/**
 * True for the moment after `selected` turns from true to false, so a theme can play a leaving
 * animation on the card being left (a CSS animation only starts when its selector begins to match, so
 * the old card has nothing to match without this). The mark ends when the card's own animation ends
 * (`onAnimationEnd`), or after LEAVING_MARK_FALLBACK_MS when nothing animates. Turning selected again
 * clears it at once.
 */
export function useLeavingMark(selected: boolean) {
  const [previous, setPrevious] = useState(selected)
  const [leaving, setLeaving] = useState(false)

  // Derive the mark while rendering the change, so it lands in the same commit as the deselection.
  if (previous !== selected) {
    setPrevious(selected)
    setLeaving(previous && !selected)
  }

  useEffect(() => {
    if (!leaving) {
      return
    }

    const timer = window.setTimeout(() => setLeaving(false), LEAVING_MARK_FALLBACK_MS)

    return () => window.clearTimeout(timer)
  }, [leaving])

  return {
    leaving,
    // Only the card's own animation (its ::after counts as the card) ends the mark; a child's
    // animation bubbling up (a typed label, a glyph) does not.
    onAnimationEnd: (event: Pick<AnimationEvent<HTMLElement>, 'currentTarget' | 'target'>) => {
      if (leaving && event.target === event.currentTarget) {
        setLeaving(false)
      }
    }
  }
}
