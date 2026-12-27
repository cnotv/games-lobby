import { describe, it, expect } from 'vitest'
import { GAME_TYPES } from '@/types/lobby'
import { pickableGames } from './labGames'

describe('pickableGames', () => {
  it.each([
    { showLab: false, expected: ['Pictionary', 'RhythmGame', 'Trivia'] },
    {
      showLab: true,
      expected: GAME_TYPES.filter((game) => !['Pictionary', 'RhythmGame', 'Trivia'].includes(game))
    }
  ])('offers $expected when the Lab switch is $showLab', ({ showLab, expected }) => {
    // Arrange: the switch state and expected games come from the table
    // Act
    const games = pickableGames(showLab)

    // Assert
    expect(games).toEqual(expected)
  })
})
