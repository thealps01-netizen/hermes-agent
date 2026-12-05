// Classical covers for agents: public-domain paintings of Hermes (Mercury). Each comes in two crops: the
// agent card's 5:1 strip (`src`, at twice the card's size) and the agent page's hero band (`hero`,
// 1200x628). The app hands a card its cover as `--agent-cover` and the agent page its hero as
// `--agent-cover-hero`; the Portal look itself paints neither, so a theme opts in by drawing the
// variables (the Altitude themes do).
import { atom } from 'nanostores'

import bril from '@/assets/agent-cover-bril-argus.avif'
import lorrain from '@/assets/agent-cover-lorrain-apollo.avif'
import rubens from '@/assets/agent-cover-rubens-argus.avif'
import tiepolo from '@/assets/agent-cover-tiepolo-aeneas.avif'
import turnerArgus from '@/assets/agent-cover-turner-argus.avif'
import turnerHerse from '@/assets/agent-cover-turner-herse.avif'
import brilHero from '@/assets/agent-hero-bril-argus.avif'
import lorrainHero from '@/assets/agent-hero-lorrain-apollo.avif'
import rubensHero from '@/assets/agent-hero-rubens-argus.avif'
import tiepoloHero from '@/assets/agent-hero-tiepolo-aeneas.avif'
import turnerArgusHero from '@/assets/agent-hero-turner-argus.avif'
import turnerHerseHero from '@/assets/agent-hero-turner-herse.avif'

export interface AgentCover {
  id: string
  src: string
  hero: string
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
    hero: tiepoloHero,
    credit: 'Giovanni Battista Tiepolo, Mercury Appearing to Aeneas, 1757',
    source: 'https://commons.wikimedia.org/wiki/File:Giovanni_Battista_Tiepolo_-_Mercury_Appearing_to_Aeneas_-_WGA22338.jpg'
  },
  {
    id: 'turner-argus',
    src: turnerArgus,
    hero: turnerArgusHero,
    credit: 'J. M. W. Turner, Mercury and Argus, before 1836',
    source: 'https://commons.wikimedia.org/wiki/File:Turner_-_Mercury_and_Argus,_before_1836.jpg'
  },
  {
    id: 'lorrain-apollo',
    src: lorrain,
    hero: lorrainHero,
    credit: 'Claude Lorrain, Landscape with Apollo and Mercury, 1660',
    source: 'https://commons.wikimedia.org/wiki/File:Claude_Lorrain_-_Landscape_with_Apollo_and_Mercury_-_WGA05007.jpg'
  },
  {
    id: 'turner-herse',
    src: turnerHerse,
    hero: turnerHerseHero,
    credit: 'J. M. W. Turner, Mercury and Herse, 1811',
    source: 'https://commons.wikimedia.org/wiki/File:Turner_-_Mercury_and_Herse_1811_Private_Collection.jpg'
  },
  {
    id: 'rubens-argus',
    src: rubens,
    hero: rubensHero,
    credit: 'Peter Paul Rubens, Mercury and Argus, 1636–1638',
    source: 'https://commons.wikimedia.org/wiki/File:Peter_Paul_Rubens_-_Mercury_and_Argos,_1636-1638.jpg'
  },
  {
    id: 'bril-argus',
    src: bril,
    hero: brilHero,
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

/** The covers the sidebar last dealt, by `agentSidebarKey`, so another surface (the agent page) shows
 *  the same painting as the agent's card. Empty until the sidebar has listed its agents. */
export const $agentCovers = atom<ReadonlyMap<string, AgentCover>>(new Map())

/** Publishes a deal to `$agentCovers` only when some agent's cover changed, so a re-render with the
 *  same agents does not wake every reader. */
export function publishAgentCovers(next: ReadonlyMap<string, AgentCover>): void {
  const current = $agentCovers.get()

  if (current.size === next.size && [...next].every(([key, cover]) => current.get(key)?.id === cover.id)) {
    return
  }

  $agentCovers.set(next)
}
