import { describe, expect, it } from 'vitest'
import { AVATAR_DEFAULT } from '@/config/avatar'
import { normalizeAvatar, randomAvatar } from './avatarConfig'

describe('normalizeAvatar', () => {
  it('falls back to the default for missing or unknown values', () => {
    expect(normalizeAvatar(undefined)).toEqual(AVATAR_DEFAULT)
    expect(normalizeAvatar({ eyes: 'laser', color: 'red' })).toEqual(AVATAR_DEFAULT)
  })

  it('keeps valid values', () => {
    const valid = { eyes: 'wink', mouth: 'open', hair: 'crown', color: '#8ec5e8' }
    expect(normalizeAvatar(valid)).toEqual(valid)
  })
})

describe('randomAvatar', () => {
  it('picks the first option at 0 and the last just below 1', () => {
    expect(randomAvatar(() => 0)).toEqual({
      eyes: 'dots',
      mouth: 'smile',
      hair: 'none',
      color: '#f4c28d'
    })
    expect(randomAvatar(() => 0.999)).toMatchObject({ eyes: 'wink', hair: 'bow' })
  })
})
