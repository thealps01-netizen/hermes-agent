// Classical covers for agent cards: public-domain paintings of Hermes (Mercury), cropped to the card's
// 5:1 strip at twice its size. The app ships them and hands each card its own as `--agent-cover`; the
// Portal look itself paints none, so a theme opts in by drawing the variable (the Altitude themes do).
import bril from '@/assets/agent-cover-bril-argus.avif'
import lorrain from '@/assets/agent-cover-lorrain-apollo.avif'
import rubens from '@/assets/agent-cover-rubens-argus.avif'
import tiepolo from '@/assets/agent-cover-tiepolo-aeneas.avif'
import turnerArgus from '@/assets/agent-cover-turner-argus.avif'
import turnerHerse from '@/assets/agent-cover-turner-herse.avif'

export interface AgentCover {
  id: string
  src: string
  /** Credit line: artist, title, year. Every source page is on Wikimedia Commons, public domain. */
  credit: string
  source: string
}

/** The set, in the order agents receive them: the default agent always takes the first, Hermes
 *  himself in flight (Tiepolo). */
export const AGENT_COVERS: readonly AgentCover[] = [
  {
    id: 'tiepolo-aeneas',
    src: tiepolo,
    credit: 'Giovanni Battista Tiepolo, Mercury Appearing to Aeneas, 1757',
    source: 'https://commons.wikimedia.org/wiki/File:Giovanni_Battista_Tiepolo_-_Mercury_Appearing_to_Aeneas_-_WGA22338.jpg'
  },
  {
    id: 'turner-argus',
    src: turnerArgus,
    credit: 'J. M. W. Turner, Mercury and Argus, before 1836',
    source: 'https://commons.wikimedia.org/wiki/File:Turner_-_Mercury_and_Argus,_before_1836.jpg'
  },
  {
    id: 'lorrain-apollo',
    src: lorrain,
    credit: 'Claude Lorrain, Landscape with Apollo and Mercury, 1660',
    source: 'https://commons.wikimedia.org/wiki/File:Claude_Lorrain_-_Landscape_with_Apollo_and_Mercury_-_WGA05007.jpg'
  },
  {
    id: 'turner-herse',
    src: turnerHerse,
    credit: 'J. M. W. Turner, Mercury and Herse, 1811',
    source: 'https://commons.wikimedia.org/wiki/File:Turner_-_Mercury_and_Herse_1811_Private_Collection.jpg'
  },
  {
    id: 'rubens-argus',
    src: rubens,
    credit: 'Peter Paul Rubens, Mercury and Argus, 1636–1638',
    source: 'https://commons.wikimedia.org/wiki/File:Peter_Paul_Rubens_-_Mercury_and_Argos,_1636-1638.jpg'
  },
  {
    id: 'bril-argus',
    src: bril,
    credit: 'Paul Bril, Landscape with Mercury and Argus, 1606',
    source: 'https://commons.wikimedia.org/wiki/File:Paul_Bril_-_Landscape_with_Mercury_and_Argus_-_WGA03194.jpg'
  }
]

/**
 * Each agent's cover, keyed by `keyOf(agent)`. The default agent takes the first; the rest follow in
 * the order of their keys, so a cover stays with its agent when cards are reordered, searched, or
 * hidden, and changes only when agents are added or removed. Past the set's size the covers repeat.
 */
export function agentCovers<T>(
  agents: readonly T[],
  keyOf: (agent: T) => string,
  isDefault: (agent: T) => boolean
): Map<string, AgentCover> {
  const keys = [...new Set(agents.map(keyOf))]
  const defaults = new Set(agents.filter(isDefault).map(keyOf))
  const ordered = [...keys.filter(key => defaults.has(key)), ...keys.filter(key => !defaults.has(key)).sort()]

  return new Map(ordered.map((key, index) => [key, AGENT_COVERS[index % AGENT_COVERS.length]!]))
}
