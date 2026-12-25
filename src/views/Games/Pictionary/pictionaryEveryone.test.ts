import { describe, expect, it } from 'vitest'
import { guessableWords, isEveryoneRoundComplete, maskWord } from './pictionaryEveryone'

const words = { ann: 'cat', bob: 'dog', cy: 'sun' }

describe('guessableWords', () => {
  it('leaves out the guesser own word', () => {
    expect(
      guessableWords({ words, guesserId: 'ann', solvedOwnerIds: [], guessLimit: 'many' })
    ).toEqual([
      { ownerId: 'bob', word: 'dog' },
      { ownerId: 'cy', word: 'sun' }
    ])
  })

  it('leaves out drawings already solved', () => {
    expect(
      guessableWords({ words, guesserId: 'ann', solvedOwnerIds: ['bob'], guessLimit: 'many' })
    ).toEqual([{ ownerId: 'cy', word: 'sun' }])
  })

  it('offers nothing once the single guess is spent', () => {
    expect(
      guessableWords({ words, guesserId: 'ann', solvedOwnerIds: ['bob'], guessLimit: 'one' })
    ).toEqual([])
  })
})

describe('isEveryoneRoundComplete', () => {
  const playerIds = ['ann', 'bob', 'cy']

  it('with one guess each, ends when everybody has solved one', () => {
    const solves = { ann: ['bob'], bob: ['cy'], cy: ['ann'] }
    expect(isEveryoneRoundComplete({ playerIds, solves, guessLimit: 'one' })).toBe(true)
    expect(
      isEveryoneRoundComplete({ playerIds, solves: { ann: ['bob'] }, guessLimit: 'one' })
    ).toBe(false)
  })

  it('with unlimited guesses, ends when every drawing is solved by everyone else', () => {
    const solves = { ann: ['bob', 'cy'], bob: ['ann', 'cy'], cy: ['ann', 'bob'] }
    expect(isEveryoneRoundComplete({ playerIds, solves, guessLimit: 'many' })).toBe(true)
    expect(
      isEveryoneRoundComplete({ playerIds, solves: { ...solves, cy: ['ann'] }, guessLimit: 'many' })
    ).toBe(false)
  })
})

describe('maskWord', () => {
  it('hides letters and keeps the spaces', () => {
    expect(maskWord('ice cream')).toBe('___ _____')
  })
})
