import type { TriviaCategory, TriviaCategoryChoice, TriviaQuestion } from './types'

const CATEGORY_LOADERS: Record<TriviaCategory, () => Promise<{ default: unknown[] }>> = {
  science: () => import('./questions/science.json'),
  math: () => import('./questions/math.json'),
  geography: () => import('./questions/geography.json'),
  history: () => import('./questions/history.json')
}

const isTriviaQuestion = (value: unknown): value is TriviaQuestion =>
  typeof value === 'object' &&
  value !== null &&
  'question' in value &&
  typeof value.question === 'string' &&
  'correct' in value &&
  typeof value.correct === 'string' &&
  'wrong' in value &&
  Array.isArray(value.wrong) &&
  value.wrong.length === 3

/**
 * Loads one category lazily, or every category for All.
 * @param category - a category or all
 * @returns the questions of that choice
 */
export const loadQuestions = async (category: TriviaCategoryChoice): Promise<TriviaQuestion[]> => {
  const categories =
    category === 'all' ? (Object.keys(CATEGORY_LOADERS) as TriviaCategory[]) : [category]
  const banks = await Promise.all(
    categories.map((name) => CATEGORY_LOADERS[name]().then((module) => module.default))
  )
  return banks.flat().flatMap((entry) => (isTriviaQuestion(entry) ? [entry] : []))
}
