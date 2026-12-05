import { describe, expect, it } from 'vitest'

import type { SessionInfo } from '@/hermes'

import { titleBandTrail } from './portal-title-band'

const session = (over: Partial<SessionInfo>): SessionInfo =>
  ({ id: 's1', title: 'Renk paleti', preview: null, profile: 'emh', cwd: null, git_repo_root: null, ...over }) as SessionInfo

describe('titleBandTrail', () => {
  it('names the agent and the git project of the focused chat', () => {
    const trail = titleBandTrail(
      [session({ git_repo_root: 'C:\\Users\\me\\source\\last-phalanx', cwd: 'C:\\Users\\me\\source\\last-phalanx\\src' })],
      [{ name: 'emh', display_name: 'EMH' }],
      's1'
    )

    expect(trail).toEqual({ agent: 'EMH', place: 'last-phalanx' })
  })

  it('falls back to the folder, then to the chat title', () => {
    expect(titleBandTrail([session({ cwd: '/home/me/notes/' })], [], 's1')?.place).toBe('notes')
    expect(titleBandTrail([session({})], [], 's1')?.place).toBe('Renk paleti')
  })

  it('reads the untouched default profile as Hermes, and shows nothing without a focused chat', () => {
    expect(titleBandTrail([session({ profile: 'default' })], [], 's1')?.agent).toBe('Hermes')
    expect(titleBandTrail([session({})], [], null)).toBeNull()
    expect(titleBandTrail([session({})], [], 'missing')).toBeNull()
  })
})
