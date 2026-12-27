import { ANSWER_COUNT, DIFFICULTY_RANK } from './constants'
import { createSeededRandom, shuffleWithRandom } from './random'
import type {
  TriviaCategoryChoice,
  TriviaDealtQuestion,
  TriviaDifficultyChoice,
  TriviaPublicQuestion,
  TriviaQuestion
} from './types'

type DealRequest = {
  questions: TriviaQuestion[]
  category: TriviaCategoryChoice
  difficulty: TriviaDifficultyChoice
  count: number
  seed: number
  /** Easy questions first, hard last, for a mode that gets harder as it goes. */
  rampDifficulty?: boolean
}

const matchesChoice = (
  question: TriviaQuestion,
  category: TriviaCategoryChoice,
  difficulty: TriviaDifficultyChoice
): boolean =>
  (category === 'all' || question.category === category) &&
  (difficulty === 'mixed' || question.difficulty === difficulty)

const dealOne = (question: TriviaQuestion, random: () => number): TriviaDealtQuestion => {
  const options = shuffleWithRandom([question.correct, ...question.wrong], random).slice(
    0,
    ANSWER_COUNT
  )
  return {
    id: question.id,
    category: question.category,
    difficulty: question.difficulty,
    question: question.question,
    options,
    correctIndex: options.indexOf(question.correct)
  }
}

/**
 * Pick, order and shuffle the questions for a game.
 * @param request - The pool, what was asked for, how many, and the seed.
 * @returns Up to `count` questions with answers shuffled; fewer when the pool is short.
 */
export const dealQuestions = ({
  questions,
  category,
  difficulty,
  count,
  seed,
  rampDifficulty = false
}: DealRequest): TriviaDealtQuestion[] => {
  const random = createSeededRandom(seed)
  const picked = shuffleWithRandom(
    questions.filter((question) => matchesChoice(question, category, difficulty)),
    random
  ).slice(0, count)
  const ordered = rampDifficulty
    ? [...picked].sort(
        (first, second) => DIFFICULTY_RANK[first.difficulty] - DIFFICULTY_RANK[second.difficulty]
      )
    : picked
  return ordered.map((question) => dealOne(question, random))
}

/**
 * Drop the right answer from a dealt question before it is sent to players.
 * @param question - A dealt question.
 * @returns The same question without its correct index.
 */
export const toPublicQuestion = (question: TriviaDealtQuestion): TriviaPublicQuestion => ({
  id: question.id,
  category: question.category,
  difficulty: question.difficulty,
  question: question.question,
  options: question.options
})
