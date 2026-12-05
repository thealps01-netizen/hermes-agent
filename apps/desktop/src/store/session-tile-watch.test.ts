import { describe, expect, it } from 'vitest'

import { isWatchTile, type SessionTile } from './session-states'
import { mergeSessionTile, parseTileList, toStoredTile } from './session-tile-identity'

describe('watch tabs (SessionTile.watch)', () => {
  it('survive a restart, and only as watch tabs', () => {
    const stored = [toStoredTile({ storedSessionId: 'child', watch: true }), toStoredTile({ storedSessionId: 'chat' })]
    const restored = parseTileList(JSON.parse(JSON.stringify(stored)))

    expect(restored.find(tile => tile.storedSessionId === 'child')?.watch).toBe(true)
    expect(restored.find(tile => tile.storedSessionId === 'chat')).not.toHaveProperty('watch')
    expect(parseTileList([{ storedSessionId: 'x', watch: 'yes' }])[0]).not.toHaveProperty('watch')
  })

  it('keep the mark through a merge that does not name it', () => {
    const merged = mergeSessionTile({ storedSessionId: 'child', watch: true }, { storedSessionId: 'child', dir: 'center' }, 'child')

    expect(merged.watch).toBe(true)
  })

  it('are told apart from ordinary tabs by stored id', () => {
    const tiles: SessionTile[] = [{ storedSessionId: 'child', watch: true }, { storedSessionId: 'chat' }]

    expect(isWatchTile('child', tiles)).toBe(true)
    expect(isWatchTile('chat', tiles)).toBe(false)
    expect(isWatchTile(null, tiles)).toBe(false)
  })
})
