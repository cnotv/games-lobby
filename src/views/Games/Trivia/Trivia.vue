<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import LobbyLayout from '@/layout/LobbyLayout.vue'
import GameHeader from '@/components/GameHeader.vue'
import MultiplayerSidebar, { type MultiplayerPlayer } from '@/components/MultiplayerSidebar.vue'
import { useGameAudio } from '@/composables/useGameAudio'
import { useRoomId } from '@/composables/useRoomId'
import { useMultiplayerLobbyHandlers } from '@/composables/useMultiplayerLobbyHandlers'
import { gameBackground } from '@/utils/gameBackground'
import {
  loadProfile,
  NAME_ADJECTIVES,
  NAME_ANIMALS,
  PLAYER_COLORS,
  randomPick
} from '@/utils/playerProfile'
import { useTriviaStore } from '@/stores/trivia'
import { DEFAULT_CONFIG, TICK_LAST_SECONDS, TIMER_TICK_MS } from './constants'
import { useTriviaSession } from './useTriviaSession'
import TriviaLobby from './TriviaLobby.vue'
import TriviaQuestion from './TriviaQuestion.vue'
import TriviaRules from './TriviaRules.vue'
import TriviaSummary from './TriviaSummary.vue'
import type { TriviaConfig } from './types'

const LOCAL_PLAYER_ID = 'local'

const store = useTriviaStore()
const { phase, question, reveal, recap, ranking, messages } = storeToRefs(store)

const storedProfile = loadProfile()
const playerName = ref(
  storedProfile?.name ?? `${randomPick(NAME_ADJECTIVES)}${randomPick(NAME_ANIMALS)}`
)
const playerColor = ref(storedProfile?.color ?? randomPick(PLAYER_COLORS))
const backgroundStyle = { backgroundImage: gameBackground('Trivia') }
const { roomId } = useRoomId()

const config = ref<TriviaConfig>({ ...DEFAULT_CONFIG })
const session = useTriviaSession({ name: playerName.value, color: playerColor.value })

// Solo has no room to rejoin, so the shared lobby handlers get a session that only keeps the profile.
const profileOnlySession = {
  updateProfile: (name: string, color: string): void => {
    playerName.value = name
    playerColor.value = color
  },
  reconnect: (): void => {}
}
const { handleNameChange, handleColorChange, handleMatchFound, handleLeaveRoom } =
  useMultiplayerLobbyHandlers(playerName, playerColor, roomId, profileOnlySession)

const lobbyPlayers = computed(() => [
  { id: LOCAL_PLAYER_ID, name: playerName.value, color: playerColor.value }
])

const sidebarPlayers = computed((): MultiplayerPlayer[] =>
  phase.value === 'lobby'
    ? lobbyPlayers.value.map((player) => ({ ...player, score: 0, isHost: true }))
    : store.playerList.map((player) => ({
        id: player.id,
        name: player.name,
        color: player.color,
        score: player.score,
        isHost: player.id === store.hostId
      }))
)

const handleConfigChange = (key: string, value: string | number | boolean): void => {
  config.value = { ...config.value, [key]: value }
}

const { play } = useGameAudio('trivia', () => phase.value, { summary: 'end' })

const startGame = (): void => {
  play('start')
  void session.startGame({ ...config.value })
}

const backToLobby = (): void => {
  session.leave()
}

const selectedIndex = ref<number | null>(null)
const hiddenOptions = ref<number[]>([])
watch(
  () => question.value?.index,
  () => {
    selectedIndex.value = null
    hiddenOptions.value = []
  }
)

watch(reveal, (nextReveal) => {
  const mine = nextReveal?.results[LOCAL_PLAYER_ID]
  if (mine) play(mine.correct ? 'correct' : mine.chosenIndex === null ? 'timeout' : 'wrong')
})

const handleAnswer = (index: number): void => {
  selectedIndex.value = index
  session.submitAnswer(index)
}

const handleHint = (): void => {
  hiddenOptions.value = session.useHint()
}

const timeRatio = ref(1)
const lastTickSecond = ref<number | null>(null)
const timerHandle = setInterval(() => {
  const asked = question.value
  if (!asked || phase.value !== 'question') return
  if (asked.endsAt === null) return
  const windowMs = store.config.secondsPerQuestion * 1000
  const remainingMs = asked.endsAt - Date.now()
  timeRatio.value = Math.min(1, Math.max(0, remainingMs / windowMs))
  const secondsLeft = Math.ceil(remainingMs / 1000)
  if (secondsLeft <= TICK_LAST_SECONDS && secondsLeft > 0 && secondsLeft !== lastTickSecond.value) {
    lastTickSecond.value = secondsLeft
    play('tick')
  }
}, TIMER_TICK_MS)
onUnmounted(() => clearInterval(timerHandle))
watch(phase, (next) => {
  if (next === 'reveal') timeRatio.value = 0
  if (next === 'question') {
    timeRatio.value = 1
    lastTickSecond.value = null
  }
})

const me = computed(() => store.players[LOCAL_PLAYER_ID])
const canUseHint = computed(() => store.config.hints && !!me.value && !me.value.hintUsed)
</script>

<template>
  <LobbyLayout
    class="trivia"
    :phase="phase"
    :messages="messages"
    :local-peer-id="LOCAL_PLAYER_ID"
    :style="backgroundStyle"
    @leave-room="handleLeaveRoom"
  >
    <template #header>
      <GameHeader :phase="phase" @back-to-wizard="backToLobby" />
    </template>

    <template #rules>
      <TriviaRules />
    </template>

    <TriviaLobby
      v-if="phase === 'lobby'"
      :player-name="playerName"
      :player-color="playerColor"
      :is-host="true"
      :player-list="lobbyPlayers"
      :room-id="roomId"
      :config="config"
      @update:player-name="playerName = $event"
      @update:player-color="handleColorChange"
      @name-change="handleNameChange"
      @config-change="handleConfigChange"
      @start-game="startGame"
      @match-found="handleMatchFound"
      @leave-room="handleLeaveRoom"
    />

    <TriviaQuestion
      v-else-if="question && (phase === 'question' || phase === 'reveal')"
      :question="question"
      :question-number="question.index + 1"
      :total-questions="store.config.mode === 'classic' ? store.totalQuestions : 0"
      :time-ratio="question?.endsAt === null ? null : timeRatio"
      :reveal="reveal"
      :selected-index="selectedIndex"
      :hidden-options="hiddenOptions"
      :can-use-hint="canUseHint"
      :lives="store.config.mode === 'survival' ? (me?.lives ?? 0) : null"
      :score="me?.score ?? 0"
      :local-player-id="LOCAL_PLAYER_ID"
      @answer="handleAnswer"
      @hint="handleHint"
    />

    <TriviaSummary
      v-else
      :ranking="ranking"
      :recap="recap"
      :local-player-id="LOCAL_PLAYER_ID"
      @restart="startGame"
      @leave="backToLobby"
    />

    <template #sidebar>
      <MultiplayerSidebar
        :players="sidebarPlayers"
        :local-peer-id="LOCAL_PLAYER_ID"
        :messages="messages"
        chat-placeholder="Chat opens when others join"
        chat-disabled
      />
    </template>
  </LobbyLayout>
</template>
