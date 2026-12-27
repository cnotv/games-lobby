export const BASE_POINTS = 100
export const TIME_BONUS_MAX = 100
export const STREAK_STEP = 0.1
export const STREAK_BONUS_CAP = 0.5
export const FIRST_CORRECT_BONUS = 25
export const SURVIVAL_LIVES = 3
export const SURVIVAL_RAMP_EVERY = 5
export const SURVIVAL_MAX_QUESTIONS = 60
export const REVEAL_MS = 3000
export const MAX_PLAYERS = 8
export const HINT_REMOVES = 2
export const DIFFICULTY_WEIGHTS = { easy: 1, medium: 1.25, hard: 1.5 }
export const DEFAULT_CONFIG = {
  mode: 'classic',
  category: 'all',
  difficulty: 'mixed',
  questionCount: 10,
  secondsPerQuestion: 20,
  hints: false
} as const
