import type { useTriviaStore } from '@/stores/trivia'
import type {
  TriviaConfigPayload,
  TriviaEndPayload,
  TriviaQuestionPayload,
  TriviaRevealPayload,
  TriviaStartPayload
} from './types'

type TriviaStore = ReturnType<typeof useTriviaStore>

/**
 * Take on the host's lobby options.
 * @param store The Trivia store.
 * @param config The lobby options.
 */
export const applyConfig = (store: TriviaStore, config: TriviaConfigPayload): void => {
  store.mode = config.mode
  store.category = config.category
  store.difficulty = config.difficulty
  store.source = config.source
  store.questionCount = config.questionCount
  store.secondsPerQuestion = config.secondsPerQuestion
  store.hintsEnabled = config.hintsEnabled
}

/**
 * Read the lobby options into the message the host sends.
 * @param store The Trivia store.
 * @returns The options message.
 */
export const buildConfig = (store: TriviaStore): TriviaConfigPayload => ({
  mode: store.mode,
  category: store.category,
  difficulty: store.difficulty,
  source: store.source,
  questionCount: store.questionCount,
  secondsPerQuestion: store.secondsPerQuestion,
  hintsEnabled: store.hintsEnabled
})

/**
 * Reset scores and lives when a game begins.
 * @param store The Trivia store.
 * @param payload What the host sent.
 */
export const applyStart = (store: TriviaStore, payload: TriviaStartPayload): void => {
  store.resetScores(payload.lives)
  store.winnerId = null
  store.hintUsed = false
  store.round = { ...store.round, total: payload.total }
}

/**
 * Show a new question and open it for answers.
 * @param store The Trivia store.
 * @param payload What the host sent.
 */
export const applyQuestion = (store: TriviaStore, payload: TriviaQuestionPayload): void => {
  store.resetQuestionState()
  store.round = {
    number: payload.number,
    total: payload.total,
    question: payload.question,
    endsAt: payload.endsAt,
    durationSeconds: payload.durationSeconds
  }
  store.phase = 'question'
}

/**
 * Show the right answer and the points, and take on the new scores.
 * @param store The Trivia store.
 * @param payload What the host sent.
 */
export const applyReveal = (store: TriviaStore, payload: TriviaRevealPayload): void => {
  payload.players.forEach((result) => store.upsertPlayer(result))
  store.reveal = {
    correctIndex: payload.correctIndex,
    picks: payload.picks,
    points: payload.points
  }
  store.phase = 'reveal'
}

/**
 * Move to the results with the winner the host named.
 * @param store The Trivia store.
 * @param payload What the host sent.
 */
export const applyEnd = (store: TriviaStore, payload: TriviaEndPayload): void => {
  store.winnerId = payload.winnerId
  store.phase = 'summary'
}
