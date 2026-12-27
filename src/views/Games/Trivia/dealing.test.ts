import { describe, it, expect } from 'vitest'
import { dealOptions, pickQuestions, seededShuffle, survivalDifficultyAt } from './dealing'
import type { TriviaDifficulty, TriviaQuestion } from './types'

const question = (id: string, difficulty: TriviaDifficulty): TriviaQuestion => ({
  id,
  category: 'science',
  difficulty,
  question: `Question ${id}?`,
  correct: `right ${id}`,
  wrong: [`a ${id}`, `b ${id}`, `c ${id}`]
})

const bank = [
  ...Array.from({ length: 12 }, (_, index) => question(`e${index}`, 'easy')),
  ...Array.from({ length: 12 }, (_, index) => question(`m${index}`, 'medium')),
  ...Array.from({ length: 12 }, (_, index) => question(`h${index}`, 'hard'))
]

describe('seededShuffle', () => {
  it('gives the same order for the same seed', () => {
    const items = Array.from({ length: 20 }, (_, index) => index)
    expect(seededShuffle(items, 'game-1')).toEqual(seededShuffle(items, 'game-1'))
  })

  it('gives another order for another seed and keeps every item', () => {
    const items = Array.from({ length: 20 }, (_, index) => index)
    const shuffled = seededShuffle(items, 'game-1')
    expect(shuffled).not.toEqual(seededShuffle(items, 'game-2'))
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items)
  })

  it('does not change its input', () => {
    const items = [1, 2, 3, 4, 5]
    seededShuffle(items, 'x')
    expect(items).toEqual([1, 2, 3, 4, 5])
  })
})

describe('dealOptions', () => {
  it('keeps the four answers and points at the correct one', () => {
    const dealt = dealOptions(question('x', 'easy'), 'seed')
    expect(dealt.options).toHaveLength(4)
    expect(dealt.options[dealt.correctIndex]).toBe('right x')
  })

  it('is identical for every peer with the same seed', () => {
    expect(dealOptions(question('x', 'easy'), 's:1')).toEqual(
      dealOptions(question('x', 'easy'), 's:1')
    )
  })
})

describe('survivalDifficultyAt', () => {
  it('ramps every five questions and stops at hard', () => {
    expect([0, 4, 5, 9, 10, 99].map(survivalDifficultyAt)).toEqual([
      'easy',
      'easy',
      'medium',
      'medium',
      'hard',
      'hard'
    ])
  })
})

describe('pickQuestions', () => {
  it('takes the asked number of a difficulty in classic mode', () => {
    const picked = pickQuestions(
      bank,
      { mode: 'classic', difficulty: 'hard', questionCount: 5 },
      's'
    )
    expect(picked).toHaveLength(5)
    expect(picked.every((entry) => entry.difficulty === 'hard')).toBe(true)
  })

  it('gives fewer when the bank runs short', () => {
    expect(
      pickQuestions(bank, { mode: 'classic', difficulty: 'easy', questionCount: 20 }, 's')
    ).toHaveLength(12)
  })

  it('is the same list for the same seed', () => {
    const config = { mode: 'classic', difficulty: 'mixed', questionCount: 10 } as const
    expect(pickQuestions(bank, config, 's')).toEqual(pickQuestions(bank, config, 's'))
  })

  it('orders survival easy, medium, then hard, five at a time', () => {
    const picked = pickQuestions(
      bank,
      { mode: 'survival', difficulty: 'mixed', questionCount: 0 },
      's'
    )
    expect(picked.slice(0, 5).every((entry) => entry.difficulty === 'easy')).toBe(true)
    expect(picked.slice(5, 10).every((entry) => entry.difficulty === 'medium')).toBe(true)
    expect(picked.slice(10, 15).every((entry) => entry.difficulty === 'hard')).toBe(true)
    expect(new Set(picked.map((entry) => entry.id)).size).toBe(picked.length)
  })
})
