import type { Ref, ComputedRef } from 'vue'
import type { P2PSession } from '@webgamekit/multiplayer-p2p'
import type { useTriviaStore } from '@/stores/trivia'

export type TriviaCategory = 'science' | 'math' | 'geography' | 'history'
export type TriviaCategoryChoice = TriviaCategory | 'all'
export type TriviaDifficulty = 'easy' | 'medium' | 'hard'
export type TriviaDifficultyChoice = TriviaDifficulty | 'mixed'
export type TriviaMode = 'classic' | 'survival'
export type TriviaSource = 'bundled' | 'live'

export type TriviaQuestion = {
  id: string
  category: TriviaCategory
  difficulty: TriviaDifficulty
  question: string
  correct: string
  wrong: string[]
}

/** A question as dealt: answers already shuffled, the right one known only by its index. */
export type TriviaDealtQuestion = {
  id: string
  category: TriviaCategory
  difficulty: TriviaDifficulty
  question: string
  options: string[]
  correctIndex: number
}

/** What every player is sent before the answer is revealed. */
export type TriviaPublicQuestion = Omit<TriviaDealtQuestion, 'correctIndex'>

export type TriviaPoolRequest = {
  source: TriviaSource
  category: TriviaCategoryChoice
  difficulty: TriviaDifficultyChoice
  count: number
}

export type TriviaPool = {
  questions: TriviaQuestion[]
  /** True when a live fetch was asked for but the bundled bank answered instead. */
  usedFallback: boolean
}

export type TriviaConfigPayload = {
  mode: TriviaMode
  category: TriviaCategoryChoice
  difficulty: TriviaDifficultyChoice
  source: TriviaSource
  questionCount: number
  secondsPerQuestion: number
  hintsEnabled: boolean
}

export type TriviaStartPayload = { total: number; lives: number }

export type TriviaQuestionPayload = {
  number: number
  total: number
  question: TriviaPublicQuestion
  endsAt: number
  durationSeconds: number
}

export type TriviaAnswerPayload = { playerId: string; optionIndex: number }

export type TriviaPlayerResult = {
  id: string
  score: number
  streak: number
  lives: number
}

export type TriviaRevealPayload = {
  correctIndex: number
  picks: Record<string, number>
  points: Record<string, number>
  players: TriviaPlayerResult[]
}

export type TriviaHintPayload = { playerId: string; removed: number[] }

export type TriviaEndPayload = { winnerId: string | null }

export type TriviaPlayerAnswer = { optionIndex: number; remainingRatio: number; order: number }

/** What only the host holds: the dealt questions with their right answers, and who answered. */
export type TriviaHostGame = {
  dealt: TriviaDealtQuestion[]
  index: number
  answers: Record<string, TriviaPlayerAnswer>
  hintsUsed: Record<string, boolean>
  timer: ReturnType<typeof setTimeout> | null
  isFinishing: boolean
}

export type TriviaSessionOptions = {
  name: string
  color: string
  roomId: string
}

export type TriviaContext = {
  options: TriviaSessionOptions
  store: ReturnType<typeof useTriviaStore>
  session: Ref<P2PSession | null>
  localPeerId: Ref<string>
  isHost: ComputedRef<boolean>
  game: TriviaHostGame
}
