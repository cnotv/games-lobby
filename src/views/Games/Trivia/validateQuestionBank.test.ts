import { describe, it, expect } from 'vitest'
import { validateQuestionBank } from './validateQuestionBank'
import type { TriviaQuestion } from './types'
import science from './questions/science.json'
import math from './questions/math.json'
import geography from './questions/geography.json'
import history from './questions/history.json'

const validQuestion: TriviaQuestion = {
  id: 'science-1',
  category: 'science',
  difficulty: 'easy',
  question: 'Which planet is closest to the sun?',
  correct: 'Mercury',
  wrong: ['Venus', 'Earth', 'Mars']
}

describe('validateQuestionBank', () => {
  it('accepts a well formed question', () => {
    expect(validateQuestionBank([validQuestion])).toEqual([])
  })

  it('rejects a repeated answer', () => {
    const issues = validateQuestionBank([{ ...validQuestion, wrong: ['Venus', 'Mercury', 'Mars'] }])
    expect(issues.map((issue) => issue.problem)).toContain('answers are not four distinct values')
  })

  it('rejects answers that differ only by case or spacing', () => {
    const issues = validateQuestionBank([
      { ...validQuestion, wrong: [' mercury', 'Earth', 'Mars'] }
    ])
    expect(issues.map((issue) => issue.problem)).toEqual(['answers are not four distinct values'])
  })

  it('rejects a repeated id', () => {
    const issues = validateQuestionBank([validQuestion, { ...validQuestion, question: 'Another?' }])
    expect(issues.map((issue) => issue.problem)).toContain('id is used twice')
  })

  it('rejects a repeated question text', () => {
    const issues = validateQuestionBank([validQuestion, { ...validQuestion, id: 'science-2' }])
    expect(issues.map((issue) => issue.problem)).toContain('question text is used twice')
  })

  it('rejects undecoded HTML entities and true or false questions', () => {
    const issues = validateQuestionBank([
      { ...validQuestion, question: 'It&#039;s the sun?' },
      {
        ...validQuestion,
        id: 'b',
        question: 'Boolean?',
        correct: 'True',
        wrong: ['False', 'x', 'y']
      }
    ])
    expect(issues.map((issue) => issue.problem)).toEqual(
      expect.arrayContaining(['text still holds an HTML entity', 'is a true or false question'])
    )
  })

  it('rejects an unknown difficulty or empty text', () => {
    const issues = validateQuestionBank([
      { ...validQuestion, difficulty: 'extreme' as never, question: ' ' }
    ])
    expect(issues.map((issue) => issue.problem)).toEqual(
      expect.arrayContaining(['difficulty is not easy, medium or hard', 'question is empty'])
    )
  })
})

describe('bundled question bank', () => {
  const banks = { science, math, geography, history } as Record<string, TriviaQuestion[]>

  it.each(Object.entries(banks))('%s has questions that all validate', (category, questions) => {
    expect(questions.length).toBeGreaterThan(40)
    expect(questions.every((entry) => entry.category === category)).toBe(true)
    expect(validateQuestionBank(questions)).toEqual([])
  })

  it('has unique ids across every category', () => {
    const ids = Object.values(banks)
      .flat()
      .map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
