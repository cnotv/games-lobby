<script setup lang="ts">
import { computed } from 'vue'
import { LobbyUIWizard } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import type { LobbyConfigField, LobbyConfigValue } from '@/types/lobbyWizard'
import type { TriviaPlayer } from '@/stores/trivia'
import {
  CATEGORY_OPTIONS,
  DIFFICULTY_OPTIONS,
  MATCHMAKER_ROOM,
  MODE_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  SECONDS_PER_QUESTION_OPTIONS,
  SOURCE_OPTIONS
} from './constants'
import type { TriviaConfigPayload } from './types'

const props = defineProps<{
  playerName: string
  playerColor: string
  isHost: boolean
  playerList: TriviaPlayer[]
  roomId: string
  config: TriviaConfigPayload
  notice: string
}>()

const emit = defineEmits<{
  'update:playerName': [value: string]
  'update:playerColor': [value: string]
  'update:config': [key: keyof TriviaConfigPayload, value: LobbyConfigValue]
  nameChange: []
  startGame: []
  matchFound: [roomId: string]
  leaveRoom: []
}>()

const selectField = (
  key: keyof TriviaConfigPayload,
  label: string,
  value: string | number,
  options: { value: string | number; label: string }[]
): LobbyConfigField => ({ type: 'select', key, label, value, options })

const configFields = computed((): LobbyConfigField[] => [
  selectField('mode', 'Mode', props.config.mode, MODE_OPTIONS),
  selectField('category', 'Category', props.config.category, CATEGORY_OPTIONS),
  selectField('difficulty', 'Difficulty', props.config.difficulty, DIFFICULTY_OPTIONS),
  selectField('source', 'Questions', props.config.source, SOURCE_OPTIONS),
  ...(props.config.mode === 'classic'
    ? [
        selectField(
          'questionCount',
          'Rounds',
          props.config.questionCount,
          QUESTION_COUNT_OPTIONS.map((count) => ({ value: count, label: String(count) }))
        )
      ]
    : []),
  selectField(
    'secondsPerQuestion',
    'Seconds',
    props.config.secondsPerQuestion,
    SECONDS_PER_QUESTION_OPTIONS.map((seconds) => ({ value: seconds, label: String(seconds) }))
  ),
  { type: 'checkbox', key: 'hintsEnabled', label: '50/50 hint', value: props.config.hintsEnabled }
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
    @update:player-name="emit('update:playerName', $event)"
    @update:player-color="emit('update:playerColor', $event)"
    @name-change="emit('nameChange')"
    @config-change="(key, value) => emit('update:config', key as keyof TriviaConfigPayload, value)"
    @start-game="emit('startGame')"
    @match-found="emit('matchFound', $event)"
    @leave-room="emit('leaveRoom')"
  />
  <p v-if="notice" class="trivia-notice">{{ notice }}</p>
</template>

<style scoped>
.trivia-notice {
  position: absolute;
  bottom: var(--spacing-4);
  left: 0;
  right: 0;
  margin: 0;
  text-align: center;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
}
</style>
