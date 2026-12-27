import { getCurrentInstance, onUnmounted } from 'vue'
import { useTriviaStore } from '@/stores/trivia'
import { loadQuestions } from './questionBank'
import { dealOptions, pickQuestions, seededShuffle } from './dealing'
import { scoreAnswer } from './scoring'
import { HINT_REMOVES, REVEAL_MS, SURVIVAL_LIVES } from './constants'
import type {
  DealtOptions,
  TriviaAnswer,
  TriviaAnswerResult,
  TriviaConfig,
  TriviaPlayer,
  TriviaQuestion
} from './types'

interface UseTriviaSessionOptions {
  name: string
  color: string
  now?: () => number
}

const LOCAL_PLAYER_ID = 'local'

const createPlayer = (id: string, name: string, color: string, lives: number): TriviaPlayer => ({
  id,
  name,
  color,
  score: 0,
  streak: 0,
  bestStreak: 0,
  lives,
  correctCount: 0,
  answeredCount: 0,
  totalAnswerMs: 0,
  fastestAnswerMs: null,
  hintUsed: false
})

/**
 * One game of Trivia where the local player is the host. The host owns the clock, the scoring and the
 * correct answer, which only leaves this closure inside the reveal, so the same code can serve a room later.
 * @param options - the local player and an optional clock for tests
 * @returns actions to start, answer, use the hint and leave
 */
export const useTriviaSession = (options: UseTriviaSessionOptions) => {
  const store = useTriviaStore()
  const now = options.now ?? Date.now
  const state: {
    questions: TriviaQuestion[]
    dealt: DealtOptions | null
    answers: Record<string, TriviaAnswer>
    seed: string
    timer: ReturnType<typeof setTimeout> | null
  } = { questions: [], dealt: null, answers: {}, seed: '', timer: null }

  const clearTimer = (): void => {
    if (state.timer) clearTimeout(state.timer)
    state.timer = null
  }

  const isAlive = (player: TriviaPlayer): boolean =>
    store.config.mode === 'classic' || player.lives > 0

  const finishGame = (): void => {
    clearTimer()
    store.phase = 'summary'
  }

  const resultFor = (
    player: TriviaPlayer,
    correctIndex: number,
    endsAt: number,
    firstCorrectId: string | null
  ): TriviaAnswerResult => {
    const answer = state.answers[player.id]
    const correct = answer?.optionIndex === correctIndex
    const windowMs = store.config.secondsPerQuestion * 1000
    const dealtAt = endsAt - windowMs
    const answerMs = answer
      ? Math.min(windowMs, Math.max(0, answer.answeredAt - dealtAt))
      : windowMs
    return {
      playerId: player.id,
      correct,
      answerMs,
      chosenIndex: answer?.optionIndex ?? null,
      points: scoreAnswer({
        correct,
        remainingRatio: (windowMs - answerMs) / windowMs,
        previousStreak: player.streak,
        difficulty: store.question?.difficulty ?? 'easy',
        isFirstCorrect: store.playerList.length > 1 && firstCorrectId === player.id
      })
    }
  }

  const firstCorrectPlayerId = (correctIndex: number): string | null =>
    Object.entries(state.answers)
      .filter(([, answer]) => answer.optionIndex === correctIndex)
      .sort(([, a], [, b]) => a.answeredAt - b.answeredAt)[0]?.[0] ?? null

  // Question and reveal hand over to each other, so they share one object instead of calling forward.
  const flow = {
    next: (): void => {
      const index = (store.question?.index ?? -1) + 1
      const someoneAlive = store.playerList.some(isAlive)
      if (index >= state.questions.length || !someoneAlive) finishGame()
      else flow.deal(index)
    },
    close: (): void => {
      clearTimer()
      const dealt = state.dealt
      const asked = store.question
      if (!dealt || !asked || store.phase !== 'question') return
      const firstCorrectId = firstCorrectPlayerId(dealt.correctIndex)
      const results = Object.fromEntries(
        store.playerList
          .filter(isAlive)
          .map((player) => [
            player.id,
            resultFor(player, dealt.correctIndex, asked.endsAt, firstCorrectId)
          ])
      )
      Object.values(results).forEach((result) =>
        store.applyResult(result, store.config.mode === 'survival' && !result.correct)
      )
      store.showReveal({ correctIndex: dealt.correctIndex, results })
      state.timer = setTimeout(flow.next, REVEAL_MS)
    },
    deal: (index: number): void => {
      const picked = state.questions[index]
      state.dealt = dealOptions(picked, `${state.seed}:${index}`)
      state.answers = {}
      store.startQuestion({
        id: picked.id,
        question: picked.question,
        options: state.dealt.options,
        difficulty: picked.difficulty,
        index,
        endsAt: now() + store.config.secondsPerQuestion * 1000
      })
      state.timer = setTimeout(flow.close, store.config.secondsPerQuestion * 1000)
    }
  }

  const startGame = async (config: TriviaConfig): Promise<void> => {
    clearTimer()
    store.reset()
    store.config = config
    state.seed = `${now()}`
    state.questions = pickQuestions(await loadQuestions(config.category), config, state.seed)
    store.questionIds = state.questions.map((entry) => entry.id)
    store.upsertPlayer(
      createPlayer(
        LOCAL_PLAYER_ID,
        options.name,
        options.color,
        config.mode === 'survival' ? SURVIVAL_LIVES : 0
      )
    )
    if (state.questions.length === 0) finishGame()
    else flow.deal(0)
  }

  const submitAnswer = (optionIndex: number, playerId: string = LOCAL_PLAYER_ID): void => {
    const player = store.players[playerId]
    const optionCount = store.question?.options.length ?? 0
    const canAnswer =
      store.phase === 'question' &&
      player !== undefined &&
      isAlive(player) &&
      !(playerId in state.answers) &&
      optionIndex >= 0 &&
      optionIndex < optionCount
    if (!canAnswer) return
    state.answers = { ...state.answers, [playerId]: { optionIndex, answeredAt: now() } }
    store.markAnswered(playerId)
    if (store.playerList.filter(isAlive).every((alive) => alive.id in state.answers)) flow.close()
  }

  const useHint = (playerId: string = LOCAL_PLAYER_ID): number[] => {
    const player = store.players[playerId]
    const dealt = state.dealt
    if (!store.config.hints || !player || player.hintUsed || !dealt || store.phase !== 'question')
      return []
    store.upsertPlayer({ ...player, hintUsed: true })
    const wrongIndexes = dealt.options
      .map((_, index) => index)
      .filter((index) => index !== dealt.correctIndex)
    return seededShuffle(wrongIndexes, `${state.seed}:hint:${store.question?.index}`).slice(
      0,
      HINT_REMOVES
    )
  }

  const leave = (): void => {
    clearTimer()
    store.reset()
  }

  if (getCurrentInstance()) onUnmounted(leave)

  return { startGame, submitAnswer, useHint, leave }
}
