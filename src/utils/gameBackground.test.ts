import { describe, expect, it } from 'vitest'
import { GAME_BACKGROUNDS } from '@/config/gameBackgrounds'
import { GAME_TYPES } from '@/types/lobby'
import { gameBackground } from './gameBackground'

const lightness = (hex: string): number =>
  [1, 3, 5].reduce((sum, start) => sum + parseInt(hex.slice(start, start + 2), 16), 0)

describe('gameBackground', () => {
  it('is one linear gradient from the top colour to the bottom colour', () => {
    expect(gameBackground('Pictionary')).toBe('linear-gradient(180deg, #7a7fc4, #565b9c)')
  })

  it.each(GAME_TYPES)('has a lighter top than bottom for %s', (gameType) => {
    const { top, bottom } = GAME_BACKGROUNDS[gameType]
    expect(lightness(top)).toBeGreaterThan(lightness(bottom))
  })

  it('gives every game its own colour', () => {
    const tops = GAME_TYPES.map((gameType) => GAME_BACKGROUNDS[gameType].top)
    expect(new Set(tops).size).toBe(GAME_TYPES.length)
  })
})
