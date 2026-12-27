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
export const MATCHMAKER_ROOM = 'trivia-matchmaker'
export const ATTRIBUTION = 'Questions from Open Trivia DB, CC BY-SA 4.0'
export const ANSWER_KEYS = ['1', '2', '3', '4']
export const TIMER_TICK_MS = 100
export const TICK_LAST_SECONDS = 3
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
  { value: 'mixed', label: 'Mixed' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' }
]
export const QUESTION_COUNT_OPTIONS = [
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 15, label: '15' },
  { value: 20, label: '20' }
]
export const SECONDS_OPTIONS = [
  { value: 10, label: '10s' },
  { value: 15, label: '15s' },
  { value: 20, label: '20s' },
  { value: 30, label: '30s' }
]
