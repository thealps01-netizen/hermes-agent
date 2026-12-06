import { describe, expect, it } from 'vitest'

import { $composerStatusHosts, pickComposerStatusHost, registerComposerStatusHost } from './composer-status-host'

const el = (name: string) => ({ name }) as unknown as HTMLElement

describe('composer status host', () => {
  const primary = { el: el('primary'), kind: 'primary' as const, storedId: 'a' }
  const tile = { el: el('tile'), kind: 'tile' as const, storedId: 'b' }

  it('picks the primary composer when no chat tile has focus', () => {
    expect(pickComposerStatusHost([tile, primary], false, null)).toBe(primary.el)
    expect(pickComposerStatusHost([tile, primary], false, 'a')).toBe(primary.el)
  })

  it("picks the focused tile's composer, and none when that tile has no composer mounted", () => {
    expect(pickComposerStatusHost([primary, tile], true, 'b')).toBe(tile.el)
    expect(pickComposerStatusHost([primary], true, 'b')).toBeNull()
  })

  it('registers and unregisters a host', () => {
    const off = registerComposerStatusHost(tile)

    expect($composerStatusHosts.get()).toContain(tile)
    off()
    expect($composerStatusHosts.get()).not.toContain(tile)
  })
})
