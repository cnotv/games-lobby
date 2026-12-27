<script setup lang="ts">
import { computed } from 'vue'
import { LobbyUIWizard } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import type { LobbyConfigField, LobbyPlayer } from '@/types/lobbyWizard'
import {
  CATEGORY_OPTIONS,
  DIFFICULTY_OPTIONS,
  MATCHMAKER_ROOM,
  MODE_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  SECONDS_OPTIONS
} from './constants'
import type { TriviaConfig } from './types'

const props = defineProps<{
  playerName: string
  playerColor: string
  isHost: boolean
  playerList: LobbyPlayer[]
  roomId: string
  config: TriviaConfig
}>()

const emit = defineEmits<{
  'update:playerName': [value: string]
  'update:playerColor': [value: string]
  nameChange: []
  startGame: []
  matchFound: [roomId: string]
  leaveRoom: []
  configChange: [key: string, value: string | number | boolean]
}>()

const configFields = computed((): LobbyConfigField[] => [
  { type: 'select', key: 'mode', label: 'Mode', value: props.config.mode, options: MODE_OPTIONS },
  {
    type: 'select',
    key: 'category',
    label: 'Category',
    value: props.config.category,
    options: CATEGORY_OPTIONS
  },
  {
    type: 'select',
    key: 'difficulty',
    label: 'Difficulty',
    value: props.config.difficulty,
    options: DIFFICULTY_OPTIONS
  },
  ...(props.config.mode === 'classic'
    ? [
        {
          type: 'select',
          key: 'questionCount',
          label: 'Questions',
          value: props.config.questionCount,
          options: QUESTION_COUNT_OPTIONS
        } satisfies LobbyConfigField
      ]
    : []),
  {
    type: 'select',
    key: 'secondsPerQuestion',
    label: 'Seconds',
    value: props.config.secondsPerQuestion,
    options: SECONDS_OPTIONS
  },
  { type: 'checkbox', key: 'hints', label: 'Hints', value: props.config.hints }
])
</script>

<template>
  <LobbyUIWizard
    :player-name="playerName"
    :player-color="playerColor"
    :is-host="isHost"
    :player-list="playerList"
    :room-id="roomId"
    :matchmaker-room="MATCHMAKER_ROOM"
    :config-fields="configFields"
    fill
    @update:player-name="emit('update:playerName', $event)"
    @update:player-color="emit('update:playerColor', $event)"
    @name-change="emit('nameChange')"
    @config-change="(key, value) => emit('configChange', key, value)"
    @start-game="emit('startGame')"
    @match-found="emit('matchFound', $event)"
    @leave-room="emit('leaveRoom')"
  />
</template>
