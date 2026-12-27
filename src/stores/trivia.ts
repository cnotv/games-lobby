import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ChatMessage } from '@webgamekit/chat'
import { electHostId } from '../utils/electHostId'
import type {
  TriviaCategoryChoice,
  TriviaDifficultyChoice,
  TriviaMode,
  TriviaPublicQuestion,
  TriviaSource
} from '@/views/Games/Trivia/types'

export type TriviaPlayer = {
  id: string
  name: string
  color: string
  score: number
  streak: number
  lives: number
}

export type TriviaPhase = 'lobby' | 'question' | 'reveal' | 'summary'

export type TriviaRound = {
  number: number
  total: number
  question: TriviaPublicQuestion | null
  endsAt: number
  durationSeconds: number
}

export type TriviaReveal = {
  correctIndex: number
  /** Option each player picked, -1 for none. */
  picks: Record<string, number>
  points: Record<string, number>
}

const emptyPlayer = (id: string): TriviaPlayer => ({
  id,
  name: '',
  color: '',
  score: 0,
  streak: 0,
  lives: 0
})

const emptyRound = (): TriviaRound => ({
  number: 0,
  total: 0,
  question: null,
  endsAt: 0,
  durationSeconds: 0
})

export const useTriviaStore = defineStore('trivia', () => {
  const players = ref<Record<string, TriviaPlayer>>({})
  const messages = ref<ChatMessage[]>([])
  const phase = ref<TriviaPhase>('lobby')
  const round = ref<TriviaRound>(emptyRound())
  const reveal = ref<TriviaReveal | null>(null)
  const answeredPlayers = ref<Record<string, boolean>>({})
  const removedOptions = ref<number[]>([])
  const myPick = ref(-1)
  const hintUsed = ref(false)
  const winnerId = ref<string | null>(null)
  const notice = ref('')

  const mode = ref<TriviaMode>('classic')
  const category = ref<TriviaCategoryChoice>('all')
  const difficulty = ref<TriviaDifficultyChoice>('mixed')
  const source = ref<TriviaSource>('bundled')
  const questionCount = ref(10)
  const secondsPerQuestion = ref(20)
  const hintsEnabled = ref(false)

  const playerList = computed(() => Object.values(players.value).sort((a, b) => b.score - a.score))
  const hostId = computed(() => electHostId(Object.keys(players.value)))

  const upsertPlayer = (player: Partial<TriviaPlayer> & { id: string }): void => {
    const existing = players.value[player.id]
    players.value = {
      ...players.value,
      [player.id]: { ...emptyPlayer(player.id), ...existing, ...player }
    }
  }

  const removePlayer = (id: string): void => {
    players.value = Object.fromEntries(
      Object.entries(players.value).filter(([playerId]) => playerId !== id)
    )
  }

  const appendMessage = (message: ChatMessage): void => {
    messages.value = [...messages.value, message].slice(-200)
  }

  const resetQuestionState = (): void => {
    reveal.value = null
    answeredPlayers.value = {}
    removedOptions.value = []
    myPick.value = -1
  }

  const resetScores = (lives: number): void => {
    players.value = Object.fromEntries(
      Object.entries(players.value).map(([id, player]) => [
        id,
        { ...player, score: 0, streak: 0, lives }
      ])
    )
  }

  const reset = (): void => {
    players.value = {}
    messages.value = []
    phase.value = 'lobby'
    round.value = emptyRound()
    winnerId.value = null
    notice.value = ''
    hintUsed.value = false
    resetQuestionState()
  }

  return {
    players,
    messages,
    phase,
    round,
    reveal,
    answeredPlayers,
    removedOptions,
    myPick,
    hintUsed,
    winnerId,
    notice,
    mode,
    category,
    difficulty,
    source,
    questionCount,
    secondsPerQuestion,
    hintsEnabled,
    playerList,
    hostId,
    upsertPlayer,
    removePlayer,
    appendMessage,
    resetQuestionState,
    resetScores,
    reset
  }
})
