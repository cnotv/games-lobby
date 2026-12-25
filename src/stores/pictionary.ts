import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { electHostId } from '../utils/electHostId'
import type { ChatMessage } from '@webgamekit/chat'
import type { DictionaryDifficulty } from '@webgamekit/dictionary'

export type PictionaryPlayer = {
  id: string
  name: string
  color: string
  score: number
}

export type PictionaryDrawMode = 'single' | 'everyone'

export type PictionaryGuessLimit = 'one' | 'many'

export type PictionaryPhase = 'lobby' | 'choosing' | 'drawing' | 'intermission' | 'summary'

export type PictionaryRound = {
  number: number
  drawerId: string
  word: string | null
  endsAt: number | null
  choices: string[]
  // Everyone draws: each player's own word, by player id
  words: Record<string, string>
}

export const usePictionaryStore = defineStore('pictionary', () => {
  const players = ref<Record<string, PictionaryPlayer>>({})
  const messages = ref<ChatMessage[]>([])
  const phase = ref<PictionaryPhase>('lobby')
  const round = ref<PictionaryRound>({
    number: 0,
    drawerId: '',
    word: null,
    endsAt: null,
    choices: [],
    words: {}
  })
  const winnerId = ref<string | null>(null)
  const totalRounds = ref(5)
  const roundDuration = ref(60)
  const wordCount = ref(1)
  const hintCount = ref(2)
  const guessersDraw = ref(false)
  const drawMode = ref<PictionaryDrawMode>('single')
  const guessLimit = ref<PictionaryGuessLimit>('many')
  // Everyone draws: the drawings each player has solved this round, by guesser id
  const solves = ref<Record<string, string[]>>({})
  const difficulty = ref<DictionaryDifficulty>('easy')
  const intermissionEndsAt = ref<number | null>(null)
  const revealedHintIndices = ref<number[]>([])

  const playerList = computed(() =>
    Object.values(players.value).sort((playerA, playerB) => playerB.score - playerA.score)
  )

  const hostId = computed(() => electHostId(Object.keys(players.value)))

  const upsertPlayer = (player: PictionaryPlayer): void => {
    players.value = { ...players.value, [player.id]: { ...players.value[player.id], ...player } }
  }

  const removePlayer = (id: string): void => {
    players.value = Object.fromEntries(
      Object.entries(players.value).filter(([playerId]) => playerId !== id)
    )
  }

  const addScore = (id: string, points: number): void => {
    const player = players.value[id]
    if (!player) return
    upsertPlayer({ ...player, score: player.score + points })
  }

  const addSolve = (guesserId: string, ownerId: string): void => {
    solves.value = { ...solves.value, [guesserId]: [...(solves.value[guesserId] ?? []), ownerId] }
  }

  const appendMessage = (message: ChatMessage): void => {
    messages.value = [...messages.value, message].slice(-200)
  }

  const reset = (): void => {
    players.value = {}
    messages.value = []
    phase.value = 'lobby'
    round.value = { number: 0, drawerId: '', word: null, endsAt: null, choices: [], words: {} }
    winnerId.value = null
    intermissionEndsAt.value = null
    revealedHintIndices.value = []
    solves.value = {}
  }

  return {
    players,
    messages,
    phase,
    round,
    winnerId,
    totalRounds,
    roundDuration,
    wordCount,
    hintCount,
    guessersDraw,
    drawMode,
    guessLimit,
    solves,
    difficulty,
    intermissionEndsAt,
    revealedHintIndices,
    playerList,
    hostId,
    upsertPlayer,
    removePlayer,
    addScore,
    addSolve,
    appendMessage,
    reset
  }
})
