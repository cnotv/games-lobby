import { describe, it, expect } from 'vitest'
import { nextStreak, rankPlayers, scoreAnswer } from './scoring'
import type { ScoreInput, TriviaPlayer } from './types'

const base: ScoreInput = {
  correct: true,
  remainingRatio: 0,
  previousStreak: 0,
  difficulty: 'easy',
  isFirstCorrect: false
}

const player = (id: string, score: number, totalAnswerMs: number): TriviaPlayer => ({
  id,
  name: id,
  color: '#fff',
  score,
  streak: 0,
  bestStreak: 0,
  lives: 0,
  correctCount: 0,
  answeredCount: 0,
  totalAnswerMs,
  fastestAnswerMs: null,
  hintUsed: false
})

describe('scoreAnswer', () => {
  it('gives nothing for a wrong answer', () => {
    expect(scoreAnswer({ ...base, correct: false, remainingRatio: 1 })).toBe(0)
  })

  it('gives 100 at the buzzer and 200 for an instant answer', () => {
    expect(scoreAnswer(base)).toBe(100)
    expect(scoreAnswer({ ...base, remainingRatio: 1 })).toBe(200)
    expect(scoreAnswer({ ...base, remainingRatio: 0.5 })).toBe(150)
  })

  it('clamps the time bonus', () => {
    expect(scoreAnswer({ ...base, remainingRatio: 3 })).toBe(200)
    expect(scoreAnswer({ ...base, remainingRatio: -1 })).toBe(100)
  })

  it('adds 10% per streak step, capped at 50%', () => {
    expect(scoreAnswer({ ...base, previousStreak: 2 })).toBe(120)
    expect(scoreAnswer({ ...base, previousStreak: 5 })).toBe(150)
    expect(scoreAnswer({ ...base, previousStreak: 20 })).toBe(150)
  })

  it('weights by difficulty', () => {
    expect(scoreAnswer({ ...base, difficulty: 'medium' })).toBe(125)
    expect(scoreAnswer({ ...base, difficulty: 'hard' })).toBe(150)
  })

  it('adds 25 for the first correct answer after weighting', () => {
    expect(scoreAnswer({ ...base, difficulty: 'hard', isFirstCorrect: true })).toBe(175)
  })
})

describe('nextStreak', () => {
  it('grows on a correct answer and resets on a wrong one', () => {
    expect(nextStreak(true, 2)).toBe(3)
    expect(nextStreak(false, 2)).toBe(0)
  })
})

describe('rankPlayers', () => {
  it('ranks by score then by lower total answer time', () => {
    const ranked = rankPlayers([
      player('a', 300, 9000),
      player('b', 500, 20000),
      player('c', 300, 5000)
    ])
    expect(ranked.map((entry) => entry.id)).toEqual(['b', 'c', 'a'])
  })

  it('does not change the input order', () => {
    const input = [player('a', 1, 1), player('b', 2, 1)]
    rankPlayers(input)
    expect(input.map((entry) => entry.id)).toEqual(['a', 'b'])
  })
})
