import {
  DIFFICULTY_WEIGHT,
  POINTS_BASE,
  POINTS_FIRST_CORRECT_BONUS,
  POINTS_TIME_BONUS,
  STREAK_MAX_STEPS,
  STREAK_STEP
} from './constants'
import type { TriviaDifficulty } from './types'

type AnswerPointsInput = {
  /** Share of the question time left when the answer came in, 0 to 1. */
  remainingRatio: number
  difficulty: TriviaDifficulty
  /** Correct answers in a row before this one. */
  streak: number
  isFirstCorrect: boolean
}

/**
 * Points for one correct answer: faster and harder questions are worth more, a streak adds a
 * share, and the first correct answer of a shared question gets a flat bonus.
 * @param input - How the answer went.
 * @returns Whole points to add to the player's score.
 */
export const computeAnswerPoints = ({
  remainingRatio,
  difficulty,
  streak,
  isFirstCorrect
}: AnswerPointsInput): number => {
  const clampedRatio = Math.min(1, Math.max(0, remainingRatio))
  const weighted = (POINTS_BASE + POINTS_TIME_BONUS * clampedRatio) * DIFFICULTY_WEIGHT[difficulty]
  const streakMultiplier = 1 + Math.min(streak, STREAK_MAX_STEPS) * STREAK_STEP
  return Math.round(weighted * streakMultiplier) + (isFirstCorrect ? POINTS_FIRST_CORRECT_BONUS : 0)
}
