export {
  PLAYER_COLORS,
  NAME_ADJECTIVES,
  NAME_ANIMALS,
  buildRandomGradient,
  randomPick,
  loadProfile,
  saveProfile
} from '@/utils/playerProfile'

export const ROUND_DURATION_OPTIONS = [30, 60, 90, 120, 150, 180, 200]
export const WORD_COUNT_OPTIONS = [1, 2, 3]
export const HINT_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5]

export const MIN_PLAYERS = 2

// No undo, redo or clear: they replace the whole canvas and would erase the drawer's work
export const GUESSER_TOOLS = ['brush', 'eraser', 'fill', 'color', 'size'] as const

export const BRUSH_SIZE_STORAGE_KEY = 'pictionary-brush-size'
export const DEFAULT_BRUSH_SIZE = 10

export const POINTS_BASE = 100
export const POINTS_FIRST_BONUS = 50
export const POINTS_DRAWER_PER_GUESS = 25
