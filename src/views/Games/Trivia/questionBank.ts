import science from './questions/science.json'
import math from './questions/math.json'
import geography from './questions/geography.json'
import history from './questions/history.json'
import { ANSWER_COUNT } from './constants'
import type { TriviaCategory, TriviaQuestion } from './types'

const CATEGORIES: readonly string[] = ['science', 'math', 'geography', 'history']
const DIFFICULTIES: readonly string[] = ['easy', 'medium', 'hard']

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

/**
 * Check that a value is a well formed question: known category and difficulty, a question text
 * and one right answer among distinct wrong ones, so a deal always has four different options.
 * @param value - Anything, for instance a parsed JSON entry.
 * @returns True when it can be dealt.
 */
export const isTriviaQuestion = (value: unknown): value is TriviaQuestion => {
  if (typeof value !== 'object' || value === null) return false
  const candidate: Record<string, unknown> = Object.fromEntries(Object.entries(value))
  const { id, category, difficulty, question, correct, wrong } = candidate
  if (!isNonEmptyString(id) || !isNonEmptyString(question) || !isNonEmptyString(correct)) {
    return false
  }
  if (typeof category !== 'string' || !CATEGORIES.includes(category)) return false
  if (typeof difficulty !== 'string' || !DIFFICULTIES.includes(difficulty)) return false
  if (!Array.isArray(wrong) || !wrong.every(isNonEmptyString)) return false
  const options = [correct, ...wrong]
  return options.length === ANSWER_COUNT && new Set(options).size === ANSWER_COUNT
}

const keepWellFormed = (entries: unknown[]): TriviaQuestion[] => entries.filter(isTriviaQuestion)

export const BUNDLED_QUESTIONS: Record<TriviaCategory, TriviaQuestion[]> = {
  science: keepWellFormed(science),
  math: keepWellFormed(math),
  geography: keepWellFormed(geography),
  history: keepWellFormed(history)
}

export const ALL_BUNDLED_QUESTIONS: TriviaQuestion[] = Object.values(BUNDLED_QUESTIONS).flat()
