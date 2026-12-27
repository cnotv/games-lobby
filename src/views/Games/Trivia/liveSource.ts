import { OPEN_TRIVIA_CATEGORY_ID, OPEN_TRIVIA_ENDPOINT, OPEN_TRIVIA_MAX_AMOUNT } from './constants'
import { ALL_BUNDLED_QUESTIONS } from './questionBank'
import type {
  TriviaCategory,
  TriviaCategoryChoice,
  TriviaDifficulty,
  TriviaDifficultyChoice,
  TriviaPool,
  TriviaPoolRequest,
  TriviaQuestion
} from './types'

type Fetcher = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>

const decode = (text: string): string => decodeURIComponent(text)

const readString = (record: Record<string, unknown>, key: string): string | null => {
  const value = record[key]
  return typeof value === 'string' ? decode(value) : null
}

const isDifficulty = (value: string | null): value is TriviaDifficulty =>
  value === 'easy' || value === 'medium' || value === 'hard'

const toQuestion = (
  entry: unknown,
  index: number,
  category: TriviaCategory
): TriviaQuestion | null => {
  if (typeof entry !== 'object' || entry === null) return null
  const record: Record<string, unknown> = Object.fromEntries(Object.entries(entry))
  const question = readString(record, 'question')
  const correct = readString(record, 'correct_answer')
  const difficulty = readString(record, 'difficulty')
  const incorrect = record.incorrect_answers
  if (!question || !correct || !isDifficulty(difficulty) || !Array.isArray(incorrect)) return null
  const wrong = incorrect
    .filter((answer): answer is string => typeof answer === 'string')
    .map(decode)
  return { id: `live-${category}-${index}`, category, difficulty, question, correct, wrong }
}

const buildUrl = (
  category: TriviaCategory,
  difficulty: TriviaDifficultyChoice,
  amount: number
): string => {
  const parameters = new URLSearchParams({
    amount: String(Math.min(amount, OPEN_TRIVIA_MAX_AMOUNT)),
    category: String(OPEN_TRIVIA_CATEGORY_ID[category]),
    type: 'multiple',
    encode: 'url3986'
  })
  if (difficulty !== 'mixed') parameters.set('difficulty', difficulty)
  return `${OPEN_TRIVIA_ENDPOINT}?${parameters.toString()}`
}

const fetchCategory = async (
  fetcher: Fetcher,
  category: TriviaCategory,
  difficulty: TriviaDifficultyChoice,
  amount: number
): Promise<TriviaQuestion[]> => {
  const response = await fetcher(buildUrl(category, difficulty, amount))
  if (!response.ok) return []
  const body = await response.json()
  if (typeof body !== 'object' || body === null) return []
  const { response_code: responseCode, results }: Record<string, unknown> = Object.fromEntries(
    Object.entries(body)
  )
  if (responseCode !== 0 || !Array.isArray(results)) return []
  return results
    .map((entry, index) => toQuestion(entry, index, category))
    .filter((question): question is TriviaQuestion => question !== null)
}

const categoriesFor = (category: TriviaCategoryChoice): TriviaCategory[] =>
  category === 'all' ? ['science', 'math', 'geography', 'history'] : [category]

/**
 * Fetch questions from Open Trivia DB. Only the host calls this and deals the result to the
 * other players, so the service sees one request per game.
 * @param request - What to fetch.
 * @param fetcher - The fetch function, replaceable in tests.
 * @returns The questions, or an empty list when the service refuses or fails.
 */
export const fetchLiveQuestions = async (
  { category, difficulty, count }: Pick<TriviaPoolRequest, 'category' | 'difficulty' | 'count'>,
  fetcher: Fetcher = fetch
): Promise<TriviaQuestion[]> => {
  const categories = categoriesFor(category)
  const perCategory = Math.ceil(count / categories.length)
  // One at a time: the service allows a request every five seconds and answers 429 to bursts.
  const batches = await categories.reduce<Promise<TriviaQuestion[][]>>(
    async (previous, current) => [
      ...(await previous),
      await fetchCategory(fetcher, current, difficulty, perCategory).catch(() => [])
    ],
    Promise.resolve([])
  )
  return batches.flat()
}

/**
 * Load the questions a game is dealt from. A live request that comes back short falls back to
 * the bundled bank, so a game never fails to start for want of a network.
 * @param request - Source, category, difficulty and how many are needed.
 * @param fetcher - The fetch function, replaceable in tests.
 * @returns The pool and whether the bundled bank stood in for a live request.
 */
export const loadQuestionPool = async (
  request: TriviaPoolRequest,
  fetcher: Fetcher = fetch
): Promise<TriviaPool> => {
  if (request.source === 'bundled') return { questions: ALL_BUNDLED_QUESTIONS, usedFallback: false }
  const live = await fetchLiveQuestions(request, fetcher)
  return live.length >= request.count
    ? { questions: live, usedFallback: false }
    : { questions: ALL_BUNDLED_QUESTIONS, usedFallback: true }
}
