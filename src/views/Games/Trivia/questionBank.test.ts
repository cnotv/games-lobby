import { describe, expect, it } from 'vitest'
import { ALL_BUNDLED_QUESTIONS, BUNDLED_QUESTIONS, isTriviaQuestion } from './questionBank'
import scienceJson from './questions/science.json'
import mathJson from './questions/math.json'
import geographyJson from './questions/geography.json'
import historyJson from './questions/history.json'

const validQuestion = {
  id: 'x-1',
  category: 'science',
  difficulty: 'easy',
  question: 'Q?',
  correct: 'A',
  wrong: ['B', 'C', 'D']
}

describe('isTriviaQuestion', () => {
  it('accepts a well formed question', () => {
    // Arrange / Act / Assert
    expect(isTriviaQuestion(validQuestion)).toBe(true)
  })

  it.each([
    ['not an object', 'text'],
    ['null', null],
    ['unknown category', { ...validQuestion, category: 'sport' }],
    ['unknown difficulty', { ...validQuestion, difficulty: 'extreme' }],
    ['empty question', { ...validQuestion, question: ' ' }],
    ['too few wrong answers', { ...validQuestion, wrong: ['B', 'C'] }],
    ['too many wrong answers', { ...validQuestion, wrong: ['B', 'C', 'D', 'E'] }],
    ['duplicate answers', { ...validQuestion, wrong: ['A', 'C', 'D'] }],
    ['a wrong answer that is not text', { ...validQuestion, wrong: ['B', 'C', 4] }]
  ])('rejects %s', (_label, value) => {
    expect(isTriviaQuestion(value)).toBe(false)
  })
})

describe('the bundled bank', () => {
  it.each([
    ['science', scienceJson],
    ['math', mathJson],
    ['geography', geographyJson],
    ['history', historyJson]
  ])('keeps every %s entry', (category, entries) => {
    // Arrange / Act
    const kept = BUNDLED_QUESTIONS[category as keyof typeof BUNDLED_QUESTIONS]

    // Assert: nothing was dropped as malformed
    expect(kept).toHaveLength(entries.length)
  })

  it('has unique ids', () => {
    const ids = ALL_BUNDLED_QUESTIONS.map((question) => question.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(['easy', 'medium', 'hard'])(
    'has questions of %s difficulty in every category',
    (difficulty) => {
      Object.values(BUNDLED_QUESTIONS).forEach((questions) => {
        expect(questions.some((question) => question.difficulty === difficulty)).toBe(true)
      })
    }
  )
})
