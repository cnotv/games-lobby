import { describe, expect, it } from 'vitest'
import { AVATAR_DEFAULT } from '@/config/avatar'
import { cycleOption, normalizeAvatar } from './avatarConfig'

describe('normalizeAvatar', () => {
  it.each([undefined, null, 'egg', { eyes: '<script>', mouth: 3 }])(
    'falls back to the default for %o',
    (input) => {
      expect(normalizeAvatar(input)).toEqual(AVATAR_DEFAULT)
    }
  )

  it('keeps valid layers and drops anything else', () => {
    const valid = { eyes: 'dizzy', mouth: 'duck', hair: 'chick' }
    expect(normalizeAvatar({ ...valid, extra: true })).toEqual(valid)
  })
})

describe('cycleOption', () => {
  it.each([
    ['a', 1, 'b'],
    ['c', 1, 'a'],
    ['a', -1, 'c'],
    ['unknown', 1, 'a'],
    ['unknown', -1, 'c']
  ] as const)('steps from %s by %i to %s', (current, step, expected) => {
    expect(cycleOption<string>(['a', 'b', 'c'], current, step)).toBe(expected)
  })
})
