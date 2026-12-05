import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { electHostId } from '../utils/electHostId'
import { assignBandParts } from '@/views/Games/RhythmGame/bandParts'
import type { RgBandPart, RgMultiplayerMode } from '@/views/Games/RhythmGame/types'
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
  /** The round is paused for the whole room; any player sets and lifts it. */
  const isPaused = ref(false)
  watch(phase, () => (isPaused.value = false), { flush: 'sync' })
  const song = ref<RgSong>('electric-pulse')
  const difficulty = ref<RgDifficulty>(remembered.difficulty)
  /** Local to each player: a sustained note is held, or tapped when this is off. */
  const holdNotes = ref(remembered.holdNotes)
  /** Local to each player: a live Strudel song waits at each note until it is played. */
  const learningMode = ref(remembered.learningMode)
  /** Local to each player: a bass or MIDI piano is read as the lanes from the start of the round. */
  const playInstrument = ref(remembered.playInstrument)

  // The start page's options outlast the visit, Instrument included.
  watch([difficulty, holdNotes, learningMode, playInstrument], () =>
    writeStartPreferences({
      difficulty: difficulty.value,
      holdNotes: holdNotes.value,
      learningMode: learningMode.value,
      playInstrument: playInstrument.value
    })
  )
  const multiplayerMode = ref<RgMultiplayerMode>('vs')
  /** The channels of the host's song, each with its chart. */
  const bandParts = ref<RgBandPart[]>([])
  /** The channel each player held at the last start, by peer id, so nobody changes mid round. */
  const startedParts = ref<Record<string, string>>({})
  const instrument = ref<RgInstrument>('piano')
  const customNotes = ref<RhythmNote[] | null>(null)
  const customSongName = ref('')
  /** A Strudel song plays live from this code, its tempo already set for the round. */
  const customStrudelCode = ref<string | null>(null)
  const customStrudelTrack = ref<string | null>(null)
  const isStrudelTrackMuted = ref(false)
  const customTempoRate = ref(1)
  /** The lobby's picked Strudel or MIDI song, so a lobby opened again can show it. */
  const customSongValue = ref<string | null>(null)
  const backgroundNotes = ref<ScheduledNote[] | null>(null)

  const playerList = computed(() => Object.values(players.value).sort((a, b) => b.score - a.score))

  const hostId = computed(() => electHostId(Object.keys(players.value)))

  /** A song cannot wait for one player while others play it, so company turns learning off. */
  const isLearning = computed(() => learningMode.value && playerList.value.length <= 1)

  /** A band needs company and a song with channels to share out. */
  const isBand = computed(
    () =>
      multiplayerMode.value === 'band' && bandParts.value.length > 1 && playerList.value.length > 1
  )
  const partAssignments = computed(() =>
    assignBandParts(
      Object.keys(players.value),
      startedParts.value,
      bandParts.value.map((part) => part.name)
    )
  )
  const teamScore = computed(() =>
    playerList.value.reduce((total, player) => total + player.score, 0)
  )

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

  /**
   * A built-in song has no channels, so nothing of a channelled song is carried into it.
   * @param pickedSong - The built-in song
   */
  const pickBuiltInSong = (pickedSong: RgSong): void => {
    instrument.value = 'piano'
    customNotes.value = null
    backgroundNotes.value = null
    customSongName.value = ''
    customStrudelCode.value = null
    customStrudelTrack.value = null
    isStrudelTrackMuted.value = false
    customTempoRate.value = 1
    customSongValue.value = null
    bandParts.value = []
    song.value = pickedSong
  }

  const reset = (): void => {
    players.value = {}
    messages.value = []
    phase.value = 'lobby'
    winnerId.value = null
    solo.value = false
    startedParts.value = {}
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
    isPaused,
    song,
    difficulty,
    holdNotes,
    learningMode,
    isLearning,
    playInstrument,
    multiplayerMode,
    bandParts,
    startedParts,
    isBand,
    partAssignments,
    teamScore,
    instrument,
    customNotes,
    customSongName,
    customStrudelCode,
    customStrudelTrack,
    isStrudelTrackMuted,
    customTempoRate,
    customSongValue,
    backgroundNotes,
    playerList,
    hostId,
    upsertPlayer,
    removePlayer,
    updateScore,
    appendMessage,
    pickBuiltInSong,
    reset,
    resetForReplay
  }
})
