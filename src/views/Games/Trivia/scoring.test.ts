import { describe, expect, it } from 'vitest'
import { computeAnswerPoints } from './scoring'

const base = { remainingRatio: 0, difficulty: 'easy' as const, streak: 0, isFirstCorrect: false }

describe('computeAnswerPoints', () => {
  it.each([
    ['the last instant of an easy question', base, 100],
    ['an instant answer to an easy question', { ...base, remainingRatio: 1 }, 200],
    ['a half-time answer to an easy question', { ...base, remainingRatio: 0.5 }, 150],
    ['a hard question', { ...base, difficulty: 'hard' as const }, 150],
    ['a medium question', { ...base, difficulty: 'medium' as const }, 125],
    ['a streak of two', { ...base, streak: 2 }, 120],
    ['a streak past the cap', { ...base, streak: 20 }, 150],
    ['the first correct answer', { ...base, isFirstCorrect: true }, 125]
  ])('scores %s', (_label, input, expected) => {
    expect(computeAnswerPoints(input)).toBe(expected)
  })

  it('treats a ratio outside 0 to 1 as the nearest end', () => {
    expect(computeAnswerPoints({ ...base, remainingRatio: 5 })).toBe(200)
    expect(computeAnswerPoints({ ...base, remainingRatio: -1 })).toBe(100)
  })
})
