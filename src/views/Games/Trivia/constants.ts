export const MATCHMAKER_ROOM = 'trivia-matchmaker'
export const MIN_PLAYERS = 1
export const MAX_PLAYERS = 8

export const MODE_OPTIONS = [
  { value: 'classic', label: 'Classic' },
  { value: 'survival', label: 'Survival' }
]
export const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'science', label: 'Science' },
  { value: 'math', label: 'Math' },
  { value: 'geography', label: 'Geography' },
  { value: 'history', label: 'History' }
]
export const DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
  { value: 'mixed', label: 'Mixed' }
]
export const SOURCE_OPTIONS = [
  { value: 'bundled', label: 'Bundled' },
  { value: 'live', label: 'Live' }
]
export const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20]
export const SECONDS_PER_QUESTION_OPTIONS = [10, 15, 20, 30]

export const SURVIVAL_LIVES = 3
export const SURVIVAL_POOL_SIZE = 40
export const REVEAL_MS = 3_500
export const REANNOUNCE_DELAY_MS = 2_000

export const POINTS_BASE = 100
export const POINTS_TIME_BONUS = 100
export const POINTS_FIRST_CORRECT_BONUS = 25
export const STREAK_STEP = 0.1
export const STREAK_MAX_STEPS = 5

export const DIFFICULTY_WEIGHT = { easy: 1, medium: 1.25, hard: 1.5 }
export const DIFFICULTY_RANK = { easy: 0, medium: 1, hard: 2 }

export const OPEN_TRIVIA_ENDPOINT = 'https://opentdb.com/api.php'
export const OPEN_TRIVIA_CATEGORY_ID = { science: 17, math: 19, geography: 22, history: 23 }
export const OPEN_TRIVIA_MAX_AMOUNT = 50

export const ANSWER_COUNT = 4
