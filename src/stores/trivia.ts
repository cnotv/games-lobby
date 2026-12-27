import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { electHostId } from '../utils/electHostId'
import type { ChatMessage } from '@webgamekit/chat'
import { rankPlayers } from '@/views/Games/Trivia/scoring'
import { DEFAULT_CONFIG } from '@/views/Games/Trivia/constants'
import type {
  DealtQuestion,
  TriviaAnswerResult,
  TriviaConfig,
  TriviaPhase,
  TriviaPlayer,
  TriviaRecapEntry,
  TriviaReveal
} from '@/views/Games/Trivia/types'

export const useTriviaStore = defineStore('trivia', () => {
  const players = ref<Record<string, TriviaPlayer>>({})
  const messages = ref<ChatMessage[]>([])
  const phase = ref<TriviaPhase>('lobby')
  const config = ref<TriviaConfig>({ ...DEFAULT_CONFIG })
  const questionIds = ref<string[]>([])
  const question = ref<DealtQuestion | null>(null)
  const answeredIds = ref<string[]>([])
  const reveal = ref<TriviaReveal | null>(null)
  const recap = ref<TriviaRecapEntry[]>([])

  const playerList = computed(() => Object.values(players.value))
  const ranking = computed(() => rankPlayers(playerList.value))
  const hostId = computed(() => electHostId(Object.keys(players.value)))
  const totalQuestions = computed(() => questionIds.value.length)

  const upsertPlayer = (player: TriviaPlayer): void => {
    players.value = { ...players.value, [player.id]: { ...players.value[player.id], ...player } }
  }

  const removePlayer = (id: string): void => {
    players.value = Object.fromEntries(
      Object.entries(players.value).filter(([playerId]) => playerId !== id)
    )
    answeredIds.value = answeredIds.value.filter((answeredId) => answeredId !== id)
  }

  const markAnswered = (id: string): void => {
    answeredIds.value = answeredIds.value.includes(id)
      ? answeredIds.value
      : [...answeredIds.value, id]
  }

  const applyResult = (result: TriviaAnswerResult, lifeLost: boolean): void => {
    const player = players.value[result.playerId]
    if (!player) return
    const streak = result.correct ? player.streak + 1 : 0
    upsertPlayer({
      ...player,
      score: player.score + result.points,
      streak,
      bestStreak: Math.max(player.bestStreak, streak),
      lives: player.lives - (lifeLost ? 1 : 0),
      correctCount: player.correctCount + (result.correct ? 1 : 0),
      answeredCount: player.answeredCount + 1,
      totalAnswerMs: player.totalAnswerMs + result.answerMs,
      fastestAnswerMs: result.correct
        ? Math.min(player.fastestAnswerMs ?? Infinity, result.answerMs)
        : player.fastestAnswerMs
    })
  }

  const startQuestion = (dealt: DealtQuestion): void => {
    question.value = dealt
    answeredIds.value = []
    reveal.value = null
    phase.value = 'question'
  }

  const showReveal = (nextReveal: TriviaReveal): void => {
    reveal.value = nextReveal
    if (question.value) {
      recap.value = [
        ...recap.value,
        {
          question: question.value.question,
          options: question.value.options,
          correctIndex: nextReveal.correctIndex,
          results: nextReveal.results
        }
      ]
    }
    phase.value = 'reveal'
  }

  const appendMessage = (message: ChatMessage): void => {
    messages.value = [...messages.value, message].slice(-200)
  }

  const reset = (): void => {
    players.value = {}
    messages.value = []
    phase.value = 'lobby'
    questionIds.value = []
    question.value = null
    answeredIds.value = []
    reveal.value = null
    recap.value = []
  }

  return {
    players,
    messages,
    phase,
    config,
    questionIds,
    question,
    answeredIds,
    reveal,
    recap,
    playerList,
    ranking,
    hostId,
    totalQuestions,
    upsertPlayer,
    removePlayer,
    markAnswered,
    applyResult,
    startQuestion,
    showReveal,
    appendMessage,
    reset
  }
})
