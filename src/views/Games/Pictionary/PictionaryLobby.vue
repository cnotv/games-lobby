<script setup lang="ts">
import { computed } from 'vue'
import { LobbyUIWizard } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import type { LobbyConfigField } from '@/types/lobbyWizard'
import { lobbyReadOnlyField } from '@/utils/lobbyReadOnlyField'
import type { DictionaryDifficulty } from '@webgamekit/dictionary'
import type {
  PictionaryDrawMode,
  PictionaryGuessLimit,
  PictionaryPlayer
} from '@/stores/pictionary'
import {
  ROUND_DURATION_OPTIONS,
  WORD_COUNT_OPTIONS,
  HINT_COUNT_OPTIONS,
  MIN_PLAYERS
} from './constants'

const MATCHMAKER_ROOM = 'pictionary-matchmaker'

const props = defineProps<{
  playerName: string
  playerColor: string
  isHost: boolean
  playerList: PictionaryPlayer[]
  roomId: string
  difficulty: DictionaryDifficulty
  totalRounds: number
  roundDuration: number
  wordCount: number
  hintCount: number
  guessersDraw: boolean
  drawMode: PictionaryDrawMode
  guessLimit: PictionaryGuessLimit
}>()

const emit = defineEmits<{
  'update:playerName': [value: string]
  'update:playerColor': [value: string]
  'update:difficulty': [value: DictionaryDifficulty]
  'update:totalRounds': [value: number]
  'update:roundDuration': [value: number]
  'update:wordCount': [value: number]
  'update:hintCount': [value: number]
  'update:guessersDraw': [value: boolean]
  'update:drawMode': [value: PictionaryDrawMode]
  'update:guessLimit': [value: PictionaryGuessLimit]
  nameChange: []
  startGame: []
  matchFound: [roomId: string]
  leaveRoom: []
}>()

const hostFields = computed((): LobbyConfigField[] => [
  {
    type: 'select',
    key: 'difficulty',
    label: 'Difficulty',
    value: props.difficulty,
    options: [
      { value: 'easy', label: 'Easy' },
      { value: 'medium', label: 'Medium' },
      { value: 'hard', label: 'Hard' }
    ]
  },
  {
    type: 'number',
    key: 'totalRounds',
    label: 'Rounds',
    value: props.totalRounds,
    min: 1,
    max: 20
  },
  {
    type: 'select',
    key: 'roundDuration',
    label: 'Round time',
    value: props.roundDuration,
    options: ROUND_DURATION_OPTIONS.map((s) => ({ value: s, label: `${s}s` }))
  },
  {
    type: 'select',
    key: 'wordCount',
    label: 'Words',
    value: props.wordCount,
    options: WORD_COUNT_OPTIONS.map((n) => ({ value: n, label: String(n) }))
  },
  {
    type: 'select',
    key: 'hintCount',
    label: 'Hints',
    value: props.hintCount,
    options: HINT_COUNT_OPTIONS.map((n) => ({ value: n, label: String(n) }))
  },
  {
    type: 'select',
    key: 'drawMode',
    label: 'Drawers',
    value: props.drawMode,
    options: [
      { value: 'single', label: 'One per round' },
      { value: 'everyone', label: 'Everyone' }
    ]
  },
  ...(props.drawMode === 'everyone'
    ? [
        {
          type: 'select' as const,
          key: 'guessLimit',
          label: 'Guesses',
          value: props.guessLimit,
          options: [
            { value: 'one', label: 'Just one' },
            { value: 'many', label: 'As many as you can' }
          ]
        }
      ]
    : [
        {
          type: 'checkbox' as const,
          key: 'guessersDraw',
          label: 'Winners draw',
          value: props.guessersDraw
        }
      ])
])

// The host runs the room, so everyone else reads the settings and sees the host's changes live
const configFields = computed((): LobbyConfigField[] =>
  props.isHost ? hostFields.value : hostFields.value.map(lobbyReadOnlyField)
)

const handleConfig = (key: string, value: string | number | boolean): void => {
  if (!props.isHost) return
  if (key === 'difficulty') emit('update:difficulty', value as DictionaryDifficulty)
  else if (key === 'totalRounds') emit('update:totalRounds', value as number)
  else if (key === 'roundDuration') emit('update:roundDuration', value as number)
  else if (key === 'wordCount') emit('update:wordCount', value as number)
  else if (key === 'hintCount') emit('update:hintCount', value as number)
  else if (key === 'drawMode') emit('update:drawMode', value as PictionaryDrawMode)
  else if (key === 'guessLimit') emit('update:guessLimit', value as PictionaryGuessLimit)
  else if (key === 'guessersDraw') emit('update:guessersDraw', value as boolean)
}
</script>

<template>
  <LobbyUIWizard
    :player-name="playerName"
    :player-color="playerColor"
    :is-host="isHost"
    :player-list="playerList"
    :room-id="roomId"
    :matchmaker-room="MATCHMAKER_ROOM"
    :can-start="playerList.length >= MIN_PLAYERS"
    needs-others
    :config-fields="configFields"
    @update:player-name="emit('update:playerName', $event)"
    @update:player-color="emit('update:playerColor', $event)"
    @name-change="emit('nameChange')"
    @config-change="handleConfig"
    @start-game="emit('startGame')"
    @match-found="emit('matchFound', $event)"
    @leave-room="emit('leaveRoom')"
  />
</template>
