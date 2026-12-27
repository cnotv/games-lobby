<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { gameBackground } from '@/utils/gameBackground'
import { createRoomId, useRoomId } from '@/composables/useRoomId'
import {
  randomPick,
  loadProfile,
  saveProfile,
  NAME_ADJECTIVES,
  NAME_ANIMALS,
  PLAYER_COLORS
} from '@/utils/playerProfile'
import { useTriviaStore } from '@/stores/trivia'
import GameHeader from '@/components/GameHeader.vue'
import LobbyLayout from '@/layout/LobbyLayout.vue'
import MultiplayerSidebar, { type MultiplayerPlayer } from '@/components/MultiplayerSidebar.vue'
import type { LobbyConfigValue } from '@/types/lobbyWizard'
import { useTriviaSession } from './useTriviaSession'
import TriviaLobby from './TriviaLobby.vue'
import TriviaQuestion from './TriviaQuestion.vue'
import TriviaReveal from './TriviaReveal.vue'
import TriviaSummary from './TriviaSummary.vue'
import type { TriviaConfigPayload } from './types'

const route = useRoute()
const router = useRouter()
const store = useTriviaStore()
const {
  phase,
  playerList,
  players,
  messages,
  round,
  reveal,
  winnerId,
  answeredPlayers,
  removedOptions,
  myPick,
  hintUsed,
  hostId,
  notice,
  mode,
  category,
  difficulty,
  source,
  questionCount,
  secondsPerQuestion,
  hintsEnabled
} = storeToRefs(store)

const storedProfile = loadProfile()
const playerName = ref(
  storedProfile?.name ?? `${randomPick(NAME_ADJECTIVES)}${randomPick(NAME_ANIMALS)}`
)
const playerColor = ref(storedProfile?.color ?? randomPick(PLAYER_COLORS))
const backgroundStyle = { backgroundImage: gameBackground('Trivia') }
const { roomId, resolvedRoomId } = useRoomId()

const session = useTriviaSession({
  name: playerName.value,
  color: playerColor.value,
  roomId: resolvedRoomId
})
const { isHost, localPeerId } = session

const config = computed(
  (): TriviaConfigPayload => ({
    mode: mode.value,
    category: category.value,
    difficulty: difficulty.value,
    source: source.value,
    questionCount: questionCount.value,
    secondsPerQuestion: secondsPerQuestion.value,
    hintsEnabled: hintsEnabled.value
  })
)

const localPlayer = computed(() => players.value[localPeerId.value])
const isSurvival = computed(() => mode.value === 'survival')
const isEliminated = computed(() => isSurvival.value && (localPlayer.value?.lives ?? 0) <= 0)
const myPoints = computed(() => reveal.value?.points[localPeerId.value] ?? 0)
const answeredCount = computed(() => Object.keys(answeredPlayers.value).length)

const sidebarPlayers = computed((): MultiplayerPlayer[] =>
  playerList.value.map((player) => ({
    id: player.id,
    name: player.name,
    color: player.color,
    score: player.score,
    isHost: player.id === hostId.value,
    isSolved: !!answeredPlayers.value[player.id] && phase.value === 'question'
  }))
)

const timeLeft = ref(0)
const timerId = ref<ReturnType<typeof setInterval> | null>(null)
const TIMER_TICK_MS = 250
const MILLISECONDS_PER_SECOND = 1000

const stopTimer = (): void => {
  if (timerId.value) clearInterval(timerId.value)
  timerId.value = null
}

const startTimer = (): void => {
  stopTimer()
  const tick = (): void => {
    timeLeft.value = Math.max(0, (round.value.endsAt - Date.now()) / MILLISECONDS_PER_SECOND)
  }
  tick()
  timerId.value = setInterval(tick, TIMER_TICK_MS)
}

watch(
  () => [phase.value, round.value.number],
  () => (phase.value === 'question' ? startTimer() : stopTimer())
)

const handleConfig = (key: keyof TriviaConfigPayload, value: LobbyConfigValue): void => {
  store.$patch({ [key]: value })
  session.broadcastConfig()
}

const handleMatchFound = (gameRoomId: string): void => {
  roomId.value = gameRoomId
  router.replace({ query: { ...route.query, room: gameRoomId } })
  session.reconnect(gameRoomId)
}

const handleLeaveRoom = (): void => {
  const freshId = createRoomId()
  roomId.value = freshId
  router.replace({ query: { ...route.query, room: freshId } })
  session.reconnect(freshId)
}

const handleNameChange = (): void => {
  const trimmed = playerName.value.trim()
  if (!trimmed) return
  session.updateProfile(trimmed, playerColor.value)
  saveProfile(trimmed, playerColor.value)
}

const handleColorChange = (color: string): void => {
  playerColor.value = color
  session.updateProfile(playerName.value.trim() || playerName.value, color)
  saveProfile(playerName.value.trim() || playerName.value, color)
}

onMounted(() => {
  store.reset()
  session.init()
})
onUnmounted(stopTimer)
</script>

<template>
  <LobbyLayout
    class="trivia"
    :phase="phase"
    :messages="messages"
    :local-peer-id="localPeerId"
    :style="backgroundStyle"
    @leave-room="handleLeaveRoom"
  >
    <template #header>
      <GameHeader :phase="phase" @back-to-wizard="handleLeaveRoom" />
    </template>

    <template #rules>
      <ul>
        <li>Everyone gets the same question at the same time</li>
        <li>Faster correct answers and harder questions score more, and a streak adds a bonus</li>
        <li>Classic plays a set number of questions</li>
        <li>Survival costs a life for each wrong or missed answer, and gets harder as it goes</li>
        <li>Alone or with up to 8 players</li>
      </ul>
    </template>

    <TriviaLobby
      v-if="phase === 'lobby'"
      :player-name="playerName"
      :player-color="playerColor"
      :is-host="isHost"
      :player-list="playerList"
      :room-id="roomId"
      :config="config"
      :notice="notice"
      @update:player-name="playerName = $event"
      @update:player-color="handleColorChange"
      @update:config="handleConfig"
      @name-change="handleNameChange"
      @start-game="session.startGame()"
      @match-found="handleMatchFound"
      @leave-room="handleLeaveRoom"
    />

    <TriviaQuestion
      v-else-if="phase === 'question' && round.question"
      :question="round.question"
      :number="round.number"
      :total="round.total"
      :time-left="timeLeft"
      :duration-seconds="round.durationSeconds"
      :my-pick="myPick"
      :removed-options="removedOptions"
      :answered-count="answeredCount"
      :player-count="playerList.length"
      :streak="localPlayer?.streak ?? 0"
      :lives="isSurvival ? (localPlayer?.lives ?? 0) : null"
      :can-use-hint="hintsEnabled && !hintUsed && myPick < 0 && !isEliminated"
      @answer="session.submitAnswer($event)"
      @hint="session.requestHint()"
    />

    <TriviaReveal
      v-else-if="phase === 'reveal' && round.question && reveal"
      :question="round.question"
      :reveal="reveal"
      :my-pick="myPick"
      :my-points="myPoints"
      :is-eliminated="isEliminated"
    />

    <TriviaSummary
      v-else
      :player-list="playerList"
      :winner-id="winnerId"
      :local-peer-id="localPeerId"
      :is-host="isHost"
      @restart="session.startGame()"
      @leave-room="handleLeaveRoom"
    />

    <template #sidebar>
      <MultiplayerSidebar
        :players="sidebarPlayers"
        :local-peer-id="localPeerId"
        :messages="messages"
        chat-placeholder="Say something..."
        @send="session.broadcastChat($event)"
      />
    </template>
  </LobbyLayout>
</template>
