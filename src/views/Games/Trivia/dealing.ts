import { SURVIVAL_MAX_QUESTIONS } from './constants'
import type { DealtOptions, TriviaConfig, TriviaQuestion } from './types'

const hashSeed = (seed: string): number =>
  [...seed].reduce(
    (hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619),
    2166136261
  ) >>> 0

const nextRandom = (state: number): [number, number] => {
  const advanced = (state + 0x6d2b79f5) >>> 0
  const mixed = Math.imul(advanced ^ (advanced >>> 15), advanced | 1)
  const result = mixed ^ (mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61))
  return [advanced, ((result ^ (result >>> 14)) >>> 0) / 4294967296]
}

/**
 * Shuffles with a seed so every peer given the same seed gets the same order.
 * @param items - the items to shuffle, left untouched
 * @param seed - any string shared by all peers
 * @returns a new shuffled array
 */
export const seededShuffle = <T>(items: T[], seed: string): T[] =>
  items
    .reduce<{ state: number; keyed: { item: T; key: number }[] }>(
      ({ state, keyed }, item) => {
        const [advanced, key] = nextRandom(state)
        return { state: advanced, keyed: [...keyed, { item, key }] }
      },
      { state: hashSeed(seed), keyed: [] }
    )
    .keyed.sort((a, b) => a.key - b.key)
    .map(({ item }) => item)

/**
 * Puts the four answers in a seeded order and records where the correct one ended up.
 * @param question - the question to deal
 * @param seed - shared seed, usually the game seed plus the question index
 * @returns the option texts and the index of the correct one
 */
export const dealOptions = (question: TriviaQuestion, seed: string): DealtOptions => {
  const options = seededShuffle([question.correct, ...question.wrong], seed)
  return { options, correctIndex: options.indexOf(question.correct) }
}

const matchesDifficulty = (
  question: TriviaQuestion,
  difficulty: TriviaConfig['difficulty']
): boolean => difficulty === 'mixed' || question.difficulty === difficulty

const SURVIVAL_LEVELS = ['easy', 'medium', 'hard'] as const

const orderForSurvival = (pool: TriviaQuestion[]): TriviaQuestion[] => {
  const total = Math.min(pool.length, SURVIVAL_MAX_QUESTIONS)
  const levelShare = Math.ceil(total / SURVIVAL_LEVELS.length)
  const { picked } = SURVIVAL_LEVELS.reduce<{ picked: TriviaQuestion[]; owed: number }>(
    ({ picked: sofar, owed }, level) => {
      const available = pool.filter((question) => question.difficulty === level)
      const wanted = Math.min(levelShare + owed, total - sofar.length)
      const taken = available.slice(0, wanted)
      return { picked: [...sofar, ...taken], owed: wanted - taken.length }
    },
    { picked: [], owed: 0 }
  )
  return picked
}

/**
 * Picks the questions of a game from a bank. Survival spreads them over easy, medium and hard in thirds, so the difficulty only rises.
 * @param bank - every question of the chosen categories
 * @param config - mode, difficulty and how many questions
 * @param seed - shared seed so every peer gets the same list
 * @returns the ordered questions, fewer than asked when the bank runs short
 */
export const pickQuestions = (
  bank: TriviaQuestion[],
  config: Pick<TriviaConfig, 'mode' | 'difficulty' | 'questionCount'>,
  seed: string
): TriviaQuestion[] => {
  const shuffled = seededShuffle(
    bank.filter((question) => matchesDifficulty(question, config.difficulty)),
    seed
  )
  if (config.mode === 'classic') return shuffled.slice(0, config.questionCount)
  return orderForSurvival(shuffled)
}
