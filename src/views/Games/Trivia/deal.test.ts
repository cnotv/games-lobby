import { describe, expect, it } from 'vitest'
import { dealQuestions, toPublicQuestion } from './deal'
import { createSeededRandom, shuffleWithRandom } from './random'
import { ALL_BUNDLED_QUESTIONS } from './questionBank'

const baseRequest = {
  questions: ALL_BUNDLED_QUESTIONS,
  category: 'all' as const,
  difficulty: 'mixed' as const,
  count: 10,
  seed: 42
}

describe('createSeededRandom', () => {
  it('gives the same sequence for the same seed', () => {
    const first = createSeededRandom(7)
    const second = createSeededRandom(7)
    expect([first(), first(), first()]).toEqual([second(), second(), second()])
  })

  it('gives numbers from 0 up to but not including 1', () => {
    const random = createSeededRandom(1)
    const samples = Array.from({ length: 200 }, () => random())
    expect(samples.every((sample) => sample >= 0 && sample < 1)).toBe(true)
  })
})

describe('shuffleWithRandom', () => {
  it('keeps every item and leaves the input alone', () => {
    const items = [1, 2, 3, 4, 5]
    const shuffled = shuffleWithRandom(items, createSeededRandom(3))
    expect([...shuffled].sort()).toEqual(items)
    expect(items).toEqual([1, 2, 3, 4, 5])
  })
})

describe('dealQuestions', () => {
  it('deals the same questions in the same order for the same seed', () => {
    expect(dealQuestions(baseRequest)).toEqual(dealQuestions(baseRequest))
  })

  it('deals a different order for a different seed', () => {
    const first = dealQuestions(baseRequest).map((question) => question.id)
    const second = dealQuestions({ ...baseRequest, seed: 43 }).map((question) => question.id)
    expect(first).not.toEqual(second)
  })

  it.each(['science', 'math', 'geography', 'history'] as const)(
    'limits to the %s category',
    (category) => {
      const dealt = dealQuestions({ ...baseRequest, category, count: 50 })
      expect(dealt.length).toBeGreaterThan(0)
      expect(dealt.every((question) => question.category === category)).toBe(true)
    }
  )

  it('limits to one difficulty', () => {
    const dealt = dealQuestions({ ...baseRequest, difficulty: 'hard', count: 50 })
    expect(dealt.every((question) => question.difficulty === 'hard')).toBe(true)
  })

  it('returns fewer questions when the pool is short', () => {
    expect(dealQuestions({ ...baseRequest, count: 500 })).toHaveLength(ALL_BUNDLED_QUESTIONS.length)
  })

  it('puts the right answer at the index it reports, with four distinct options', () => {
    dealQuestions({ ...baseRequest, count: 50 }).forEach((dealt) => {
      const source = ALL_BUNDLED_QUESTIONS.find((question) => question.id === dealt.id)
      expect(dealt.options[dealt.correctIndex]).toBe(source?.correct)
      expect(new Set(dealt.options).size).toBe(4)
    })
  })

  it('orders easy to hard when asked to ramp', () => {
    const rank = { easy: 0, medium: 1, hard: 2 }
    const ranks = dealQuestions({ ...baseRequest, count: 50, rampDifficulty: true }).map(
      (question) => rank[question.difficulty]
    )
    expect(ranks).toEqual([...ranks].sort((first, second) => first - second))
  })
})

describe('toPublicQuestion', () => {
  it('leaves out the correct index', () => {
    const [dealt] = dealQuestions(baseRequest)
    expect('correctIndex' in toPublicQuestion(dealt)).toBe(false)
  })
})
