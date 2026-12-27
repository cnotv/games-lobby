import type { ChatMessage } from '@webgamekit/chat'
import type { TriviaPlayer } from '@/stores/trivia'
import { REVEAL_MS, SURVIVAL_LIVES, SURVIVAL_POOL_SIZE } from './constants'
import { dealQuestions, toPublicQuestion } from './deal'
import { loadQuestionPool } from './liveSource'
import { computeAnswerPoints } from './scoring'
import { applyEnd, applyQuestion, applyReveal, applyStart, buildConfig } from './triviaApply'
import {
  ANSWERED_CHANNEL,
  CHAT_CHANNEL,
  CONFIG_CHANNEL,
  END_CHANNEL,
  HINT_CHANNEL,
  QUESTION_CHANNEL,
  REVEAL_CHANNEL,
  START_CHANNEL,
  sendToPeers
} from './triviaChannels'
import type {
  TriviaContext,
  TriviaDealtQuestion,
  TriviaEndPayload,
  TriviaHintPayload,
  TriviaHostGame,
  TriviaPlayerResult,
  TriviaQuestionPayload,
  TriviaRevealPayload,
  TriviaStartPayload
} from './types'

// The host judges time on its own clock, so a slow connection cannot cost an answer the round.
const ANSWER_GRACE_MS = 400
const MILLISECONDS_PER_SECOND = 1000
const HINT_REMOVED_COUNT = 2

/**
 * Make the state only the host keeps for a game.
 * @returns An empty host game.
 */
export const createHostGame = (): TriviaHostGame => ({
  dealt: [],
  index: 0,
  answers: {},
  hintsUsed: {},
  timer: null,
  isFinishing: false
})

/**
 * Make a chat line from the system.
 * @param text The message text.
 * @returns The chat message.
 */
export const systemMessage = (text: string): ChatMessage => ({
  id: crypto.randomUUID(),
  senderId: 'system',
  senderName: 'System',
  text,
  timestamp: Date.now(),
  kind: 'system'
})

const isAlive = (player: TriviaPlayer, mode: string): boolean =>
  mode !== 'survival' || player.lives > 0

/**
 * Stop the host's pending question or reveal timer.
 * @param context The session context.
 */
export const clearHostTimer = ({ game }: TriviaContext): void => {
  if (game.timer) clearTimeout(game.timer)
  game.timer = null
}

/**
 * List the players still in the game; in Classic that is everyone.
 * @param context The session context.
 * @returns The living players, best score first.
 */
export const livingPlayers = ({ store }: TriviaContext): TriviaPlayer[] =>
  store.playerList.filter((player) => isAlive(player, store.mode))

const everyLivingPlayerAnswered = (context: TriviaContext): boolean =>
  livingPlayers(context).every((living) => context.game.answers[living.id])

const decideWinner = (context: TriviaContext): string | null => {
  const { store } = context
  const living = livingPlayers(context)
  const lastStanding = store.mode === 'survival' && store.playerList.length > 1
  return lastStanding && living.length === 1 ? living[0].id : (store.playerList[0]?.id ?? null)
}

const endGame = (context: TriviaContext): void => {
  clearHostTimer(context)
  const payload: TriviaEndPayload = { winnerId: decideWinner(context) }
  applyEnd(context.store, payload)
  sendToPeers(context, END_CHANNEL, payload)
}

const isGameOver = (context: TriviaContext): boolean => {
  const { store, game } = context
  const reachedLastQuestion = game.index + 1 >= game.dealt.length
  if (store.mode !== 'survival') return reachedLastQuestion
  const aliveCount = livingPlayers(context).length
  const everyoneOut = store.playerList.length > 1 ? aliveCount <= 1 : aliveCount === 0
  return reachedLastQuestion || everyoneOut
}

const scoreAnswers = (
  context: TriviaContext,
  dealt: TriviaDealtQuestion
): { result: TriviaPlayerResult; points: number }[] => {
  const { store, game } = context
  const correctOrders = Object.values(game.answers)
    .filter((answer) => answer.optionIndex === dealt.correctIndex)
    .map((answer) => answer.order)
  const firstCorrectOrder = Math.min(...correctOrders)
  return livingPlayers(context).map((player) => {
    const answer = game.answers[player.id]
    const isCorrect = answer?.optionIndex === dealt.correctIndex
    const points = isCorrect
      ? computeAnswerPoints({
          remainingRatio: answer.remainingRatio,
          difficulty: dealt.difficulty,
          streak: player.streak,
          isFirstCorrect: store.playerList.length > 1 && answer.order === firstCorrectOrder
        })
      : 0
    const lostLife = store.mode === 'survival' && !isCorrect
    return {
      points,
      result: {
        id: player.id,
        score: player.score + points,
        streak: isCorrect ? player.streak + 1 : 0,
        lives: lostLife ? player.lives - 1 : player.lives
      }
    }
  })
}

/**
 * Score the answers and reveal the right one, then queue the next question.
 * @param context The session context.
 */
export const finishQuestion = (context: TriviaContext): void => {
  const { store, game, isHost } = context
  if (!isHost.value || game.isFinishing || store.phase !== 'question') return
  game.isFinishing = true
  clearHostTimer(context)
  const dealt = game.dealt[game.index]
  const scored = scoreAnswers(context, dealt)
  const payload: TriviaRevealPayload = {
    correctIndex: dealt.correctIndex,
    picks: Object.fromEntries(
      livingPlayers(context).map((player) => [
        player.id,
        game.answers[player.id]?.optionIndex ?? -1
      ])
    ),
    points: Object.fromEntries(scored.map(({ result, points }) => [result.id, points])),
    players: scored.map(({ result }) => result)
  }
  applyReveal(store, payload)
  sendToPeers(context, REVEAL_CHANNEL, payload)
  game.timer = setTimeout(() => {
    if (isGameOver(context)) endGame(context)
    else presentQuestion(context, game.index + 1)
  }, REVEAL_MS)
}

const presentQuestion = (context: TriviaContext, index: number): void => {
  const { store, game } = context
  game.index = index
  game.answers = {}
  game.isFinishing = false
  const durationSeconds = store.secondsPerQuestion
  const payload: TriviaQuestionPayload = {
    number: index + 1,
    total: game.dealt.length,
    question: toPublicQuestion(game.dealt[index]),
    endsAt: Date.now() + durationSeconds * MILLISECONDS_PER_SECOND,
    durationSeconds
  }
  applyQuestion(store, payload)
  sendToPeers(context, QUESTION_CHANNEL, payload)
  clearHostTimer(context)
  game.timer = setTimeout(
    () => finishQuestion(context),
    durationSeconds * MILLISECONDS_PER_SECOND + ANSWER_GRACE_MS
  )
}

/**
 * Take one player's answer, on the host only, and close the question once all have answered.
 * @param context The session context.
 * @param playerId The player's id.
 * @param optionIndex The option the player picked.
 */
export const recordAnswer = (
  context: TriviaContext,
  playerId: string,
  optionIndex: number
): void => {
  const { store, game, isHost } = context
  const player = store.players[playerId]
  const isOpen = isHost.value && store.phase === 'question' && !game.isFinishing
  if (!isOpen || !player || !isAlive(player, store.mode) || game.answers[playerId]) return
  const durationMs = store.round.durationSeconds * MILLISECONDS_PER_SECOND
  game.answers = {
    ...game.answers,
    [playerId]: {
      optionIndex,
      remainingRatio: (store.round.endsAt - Date.now()) / durationMs,
      order: Object.keys(game.answers).length
    }
  }
  store.answeredPlayers = { ...store.answeredPlayers, [playerId]: true }
  sendToPeers(context, ANSWERED_CHANNEL, { playerId })
  if (everyLivingPlayerAnswered(context)) finishQuestion(context)
}

/**
 * Give a player the two wrong options to drop, once per game, on the host only.
 * @param context The session context.
 * @param playerId The player's id.
 */
export const handleHintRequest = (context: TriviaContext, playerId: string): void => {
  const { store, game, isHost, localPeerId } = context
  const dealt = game.dealt[game.index]
  const isAllowed =
    isHost.value &&
    store.hintsEnabled &&
    store.phase === 'question' &&
    !game.hintsUsed[playerId] &&
    !game.answers[playerId] &&
    dealt
  if (!isAllowed) return
  game.hintsUsed = { ...game.hintsUsed, [playerId]: true }
  const removed = dealt.options
    .map((_option, index) => index)
    .filter((index) => index !== dealt.correctIndex)
    .slice(0, HINT_REMOVED_COUNT)
  const payload: TriviaHintPayload = { playerId, removed }
  if (playerId === localPeerId.value) store.removedOptions = removed
  sendToPeers(context, HINT_CHANNEL, payload)
}

/**
 * Deal the questions and open the first one, on the host only.
 * @param context The session context.
 */
export const startGame = async (context: TriviaContext): Promise<void> => {
  const { store, game, isHost } = context
  if (!isHost.value) return
  clearHostTimer(context)
  sendToPeers(context, CONFIG_CHANNEL, buildConfig(store))
  const isSurvival = store.mode === 'survival'
  const count = isSurvival ? SURVIVAL_POOL_SIZE : store.questionCount
  const pool = await loadQuestionPool({
    source: store.source,
    category: store.category,
    difficulty: store.difficulty,
    count
  })
  game.dealt = dealQuestions({
    questions: pool.questions,
    category: store.category,
    difficulty: store.difficulty,
    count,
    seed: Date.now(),
    rampDifficulty: isSurvival
  })
  store.notice = game.dealt.length === 0 ? 'No questions match these options.' : ''
  if (game.dealt.length === 0) return
  if (pool.usedFallback) {
    const message = systemMessage('Live questions were unavailable, so the bundled ones are used.')
    store.appendMessage(message)
    sendToPeers(context, CHAT_CHANNEL, message)
  }
  game.hintsUsed = {}
  const startPayload: TriviaStartPayload = {
    total: game.dealt.length,
    lives: isSurvival ? SURVIVAL_LIVES : 0
  }
  applyStart(store, startPayload)
  sendToPeers(context, START_CHANNEL, startPayload)
  presentQuestion(context, 0)
}

/**
 * Close a question early when the player who had yet to answer has left.
 * @param context The session context.
 */
export const finishIfAllAnswered = (context: TriviaContext): void => {
  const { store, isHost } = context
  if (isHost.value && store.phase === 'question' && everyLivingPlayerAnswered(context)) {
    finishQuestion(context)
  }
}
