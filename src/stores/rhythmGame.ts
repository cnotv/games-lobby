import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { electHostId } from '../utils/electHostId'
import type { ChatMessage } from '@webgamekit/chat'
import type { ScheduledNote } from '@webgamekit/audio'
import {
  readStartPreferences,
  writeStartPreferences
} from '@/views/Games/RhythmGame/startPreferences'
import type {
  RgSong,
  RgDifficulty,
  RgInstrument,
  RhythmNote
} from '@/views/Games/RhythmGame/config'

export type RgScore = {
  score: number
  combo: number
  maxCombo: number
  perfect: number
  good: number
  miss: number
}

export type RgPlayer = {
  id: string
  name: string
  color: string
  score: number
  combo: number
  maxCombo: number
  perfect: number
  good: number
  miss: number
}

export type RgPhase = 'lobby' | 'playing' | 'summary'

export const useRhythmGameStore = defineStore('rhythmGame', () => {
  const remembered = readStartPreferences()
  const players = ref<Record<string, RgPlayer>>({})
  const messages = ref<ChatMessage[]>([])
  const phase = ref<RgPhase>('lobby')
  const winnerId = ref<string | null>(null)
  const solo = ref(false)
  const song = ref<RgSong>('electric-pulse')
  const difficulty = ref<RgDifficulty>(remembered.difficulty)
  /** Local to each player: a sustained note is held, or tapped when this is off. */
  const holdNotes = ref(remembered.holdNotes)
  /** Local to each player: a live Strudel song waits at each note until it is played. */
  const learningMode = ref(remembered.learningMode)
  /** Local to each player: a bass is read as the lanes from the start of the round. */
  const useBass = ref(remembered.useBass)

  /** Local to each player: a MIDI keyboard is read as the lanes from the start of the round. */
  const useMidiPiano = ref(remembered.useMidiPiano)

  // The start page's options outlast the visit, Use bass included.
  watch([difficulty, holdNotes, learningMode, useBass, useMidiPiano], () =>
    writeStartPreferences({
      difficulty: difficulty.value,
      holdNotes: holdNotes.value,
      learningMode: learningMode.value,
      useBass: useBass.value,
      useMidiPiano: useMidiPiano.value
    })
  )
  const instrument = ref<RgInstrument>('piano')
  const customNotes = ref<RhythmNote[] | null>(null)
  const customSongName = ref('')
  /** A Strudel song plays live from this code, its tempo already set for the round. */
  const customStrudelCode = ref<string | null>(null)
  const customTempoRate = ref(1)
  /** The lobby's picked Strudel or MIDI song, so a lobby opened again can show it. */
  const customSongValue = ref<string | null>(null)
  const backgroundNotes = ref<ScheduledNote[] | null>(null)

  const playerList = computed(() => Object.values(players.value).sort((a, b) => b.score - a.score))

  const hostId = computed(() => electHostId(Object.keys(players.value)))

  const upsertPlayer = (player: RgPlayer): void => {
    players.value = { ...players.value, [player.id]: { ...players.value[player.id], ...player } }
  }

  const removePlayer = (id: string): void => {
    players.value = Object.fromEntries(Object.entries(players.value).filter(([pid]) => pid !== id))
  }

  const updateScore = (id: string, data: RgScore): void => {
    const player = players.value[id]
    if (!player) return
    upsertPlayer({ ...player, ...data })
  }

  const appendMessage = (message: ChatMessage): void => {
    messages.value = [...messages.value, message].slice(-200)
  }

  const reset = (): void => {
    players.value = {}
    messages.value = []
    phase.value = 'lobby'
    winnerId.value = null
    solo.value = false
  }

  const resetForReplay = (): void => {
    players.value = Object.fromEntries(
      Object.entries(players.value).map(([id, p]) => [
        id,
        { ...p, score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0 }
      ])
    )
    phase.value = 'lobby'
    winnerId.value = null
  }

  return {
    players,
    messages,
    phase,
    winnerId,
    solo,
    song,
    difficulty,
    holdNotes,
    learningMode,
    useBass,
    useMidiPiano,
    instrument,
    customNotes,
    customSongName,
    customStrudelCode,
    customTempoRate,
    customSongValue,
    backgroundNotes,
    playerList,
    hostId,
    upsertPlayer,
    removePlayer,
    updateScore,
    appendMessage,
    reset,
    resetForReplay
  }
})
