import { describe, it, expect } from 'vitest'
import { dealOptions, pickQuestions, seededShuffle } from './dealing'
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

  it('spreads survival over easy, medium and hard, rising all the way', () => {
    const picked = pickQuestions(
      bank,
      { mode: 'survival', difficulty: 'mixed', questionCount: 0 },
      's'
    )
    const levels = picked.map((entry) => entry.difficulty)
    expect(levels).toEqual([
      ...Array(12).fill('easy'),
      ...Array(12).fill('medium'),
      ...Array(12).fill('hard')
    ])
    expect(new Set(picked.map((entry) => entry.id)).size).toBe(picked.length)
  })

  it('keeps the spread when the bank is large', () => {
    const large = Array.from({ length: 300 }, (_, index) =>
      question(`q${index}`, (['easy', 'medium', 'hard'] as const)[index % 3])
    )
    const levels = pickQuestions(
      large,
      { mode: 'survival', difficulty: 'mixed', questionCount: 0 },
      's'
    ).map((entry) => entry.difficulty)
    expect(levels.filter((level) => level === 'easy')).toHaveLength(20)
    expect(levels.filter((level) => level === 'medium')).toHaveLength(20)
    expect(levels.filter((level) => level === 'hard')).toHaveLength(20)
    expect(levels.slice(0, 20).every((level) => level === 'easy')).toBe(true)
  })

  it('moves a missing level share to the next harder one', () => {
    const noMedium = bank.filter((entry) => entry.difficulty !== 'medium')
    const picked = pickQuestions(
      noMedium,
      { mode: 'survival', difficulty: 'mixed', questionCount: 0 },
      's'
    )
    expect(picked.map((entry) => entry.difficulty)).toEqual([
      ...Array(8).fill('easy'),
      ...Array(12).fill('hard')
    ])
  })
})
