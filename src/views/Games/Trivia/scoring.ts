import {
  BASE_POINTS,
  DIFFICULTY_WEIGHTS,
  FIRST_CORRECT_BONUS,
  STREAK_BONUS_CAP,
  STREAK_STEP,
  TIME_BONUS_MAX
} from './constants'
import type { ScoreInput, TriviaPlayer } from './types'

const clampRatio = (ratio: number): number => Math.min(1, Math.max(0, ratio))

/**
 * Points for one answer: base plus a time bonus, raised by the streak and the difficulty, plus the first-correct bonus.
 * @param input - how the answer went
 * @param input.correct - whether the chosen option was right
 * @param input.remainingRatio - share of the time still left when answering, 0 to 1
 * @param input.previousStreak - consecutive correct answers before this one
 * @param input.difficulty - difficulty of the question
 * @param input.isFirstCorrect - whether nobody else answered correctly first
 * @returns whole points, 0 for a wrong answer
 */
export const scoreAnswer = ({
  correct,
  remainingRatio,
  previousStreak,
  difficulty,
  isFirstCorrect
}: ScoreInput): number => {
  if (!correct) return 0
  const timed = BASE_POINTS + TIME_BONUS_MAX * clampRatio(remainingRatio)
  const streakMultiplier = 1 + Math.min(previousStreak * STREAK_STEP, STREAK_BONUS_CAP)
  const weighted = Math.round(timed * streakMultiplier * DIFFICULTY_WEIGHTS[difficulty])
  return weighted + (isFirstCorrect ? FIRST_CORRECT_BONUS : 0)
}

/**
 * Streak after an answer: one longer when correct, back to zero otherwise.
 * @param correct - whether the answer was right
 * @param streak - streak before the answer
 * @returns the new streak
 */
export const nextStreak = (correct: boolean, streak: number): number => (correct ? streak + 1 : 0)

/**
 * Final ranking: highest score first, ties broken by the lower total answer time.
 * @param players - every player of the game
 * @returns a new array in rank order
 */
export const rankPlayers = (players: TriviaPlayer[]): TriviaPlayer[] =>
  [...players].sort((a, b) => b.score - a.score || a.totalAnswerMs - b.totalAnswerMs)
