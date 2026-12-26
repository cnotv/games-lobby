<script setup lang="ts">
import { gameBackground } from '@/utils/gameBackground'
import { createRoomId, useRoomId } from '@/composables/useRoomId'
import { ref, computed, watch, onUnmounted, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { usePictionaryStore } from '@/stores/pictionary'
import type { StrokeEvent, FillEvent } from '@webgamekit/canvas-editor'
import { usePictionarySession } from './usePictionarySession'
import { usePictionaryTimer } from './usePictionaryTimer'
import {
  randomPick,
  loadProfile,
  saveProfile,
  NAME_ADJECTIVES,
  NAME_ANIMALS,
  PLAYER_COLORS
} from './constants'
import GameHeader from '@/components/GameHeader.vue'
import { useGameAudio } from '@/composables/useGameAudio'
import LobbyLayout from '@/layout/LobbyLayout.vue'
import PictionaryLobby from './PictionaryLobby.vue'
import PictionaryChoosing from './PictionaryChoosing.vue'
import PictionaryDrawing from './PictionaryDrawing.vue'
import PictionaryEveryone from './PictionaryEveryone.vue'
import PictionaryIntermission from './PictionaryIntermission.vue'
import PictionarySummary from './PictionarySummary.vue'
import MultiplayerSidebar, { type MultiplayerPlayer } from '@/components/MultiplayerSidebar.vue'

const route = useRoute()
const router = useRouter()
const store = usePictionaryStore()
const { play } = useGameAudio('pictionary', () => store.phase, {
  choosing: 'start',
  intermission: 'roundEnd',
  summary: 'end'
})
const {
  phase,
  round,
  playerList,
  messages,
  winnerId,
  totalRounds,
  roundDuration,
  wordCount,
  hintCount,
  guessersDraw,
  drawMode,
  guessLimit,
  solves,
  intermissionEndsAt,
  revealedHintIndices,
  difficulty
} = storeToRefs(store)

const storedProfile = loadProfile()
const playerName = ref(
  storedProfile?.name ?? `${randomPick(NAME_ADJECTIVES)}${randomPick(NAME_ANIMALS)}`
)
const playerColor = ref(storedProfile?.color ?? randomPick(PLAYER_COLORS))
const backgroundStyle = { backgroundImage: gameBackground('Pictionary') }
const drawingReference = ref<InstanceType<typeof PictionaryDrawing> | null>(null)
const everyoneReference = ref<InstanceType<typeof PictionaryEveryone> | null>(null)

const { roomId, resolvedRoomId } = useRoomId()

const maskedWord = computed(() => {
  const word = round.value.word
  if (!word) return ''
  const indices = new Set(revealedHintIndices.value)
  return [...word].map((char, i) => (char === ' ' ? ' ' : indices.has(i) ? char : '_')).join('')
})

const session = usePictionarySession({
  name: playerName.value,
  color: playerColor.value,
  roomId: resolvedRoomId,
  onRemoteStroke: (payload, ownerId) =>
    store.drawMode === 'everyone'
      ? everyoneReference.value?.renderSegment(ownerId, payload)
      : drawingReference.value?.renderSegment(payload),
  onRemoteFill: (payload, ownerId) =>
    store.drawMode === 'everyone'
      ? everyoneReference.value?.renderFill(ownerId, payload)
      : drawingReference.value?.renderFill(payload),
  onRemoteRestore: (dataUrl, ownerId) =>
    store.drawMode === 'everyone'
      ? everyoneReference.value?.silentRestore(ownerId, dataUrl)
      : drawingReference.value?.silentRestore(dataUrl),
  onRemoteClear: (ownerId) =>
    store.drawMode === 'everyone'
      ? everyoneReference.value?.silentClear(ownerId)
      : drawingReference.value?.silentClear()
})

const { isHost, isDrawer, canDraw, localPeerId } = session
const hasOtherPlayers = computed(() => playerList.value.length > 1)
const COUNTDOWN_TICK_SECONDS = 5
watch(
  () => messages.value.length,
  () => {
    const latest = messages.value.at(-1)
    if (latest?.kind === 'success') play('correct')
    else if (latest?.senderId === 'system' && latest.text.endsWith('is very close!')) play('close')
  }
)
watch(
  () => revealedHintIndices.value.length,
  (revealed, before) => {
    if (revealed > before) play('hint')
  }
)

const sidebarPlayers = computed((): MultiplayerPlayer[] =>
  playerList.value.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    score: p.score,
    isHost: p.id === store.hostId,
    isDrawer: p.id === round.value.drawerId
  }))
)

const { timeLeft, intermissionLeft } = usePictionaryTimer({
  round,
  phase,
  intermissionEndsAt,
  isHost,
  isDrawer,
  onRoundTimeout: () => session.endRound(),
  onChoiceTimeout: (choices) => {
    session.pickWord(choices[Math.floor(Math.random() * choices.length)])
  }
})

watch(timeLeft, (seconds) => {
  if (phase.value === 'drawing' && seconds > 0 && seconds <= COUNTDOWN_TICK_SECONDS) play('tick')
})

// A guest reads the host's settings, so every change the host makes goes out as it happens
watch(
  [
    difficulty,
    totalRounds,
    roundDuration,
    wordCount,
    hintCount,
    guessersDraw,
    drawMode,
    guessLimit
  ],
  () => {
    if (phase.value === 'lobby') session.shareConfig()
  }
)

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

const handleStroke = (event: StrokeEvent): void => {
  session.broadcastStroke(event)
}

const handleFill = (event: FillEvent): void => {
  play('fill')
  session.broadcastFill(event)
}

const handleClear = (): void => {
  play('clear')
  session.broadcastClear()
}

const handlePickWord = (word: string): void => {
  play('pick')
  session.pickWord(word)
}

const handleUndoRedo = (dataUrl: string): void => {
  session.broadcastCanvasRestore(dataUrl)
}

onMounted(() => {
  store.reset()
  session.init()
})
</script>

<template>
  <LobbyLayout
    class="pictionary"
    :class="{ 'pictionary--shared-canvases': drawMode === 'everyone' && phase === 'drawing' }"
    :phase="phase"
    :messages="messages"
    :local-peer-id="localPeerId"
    open-chat-in-play
    :style="backgroundStyle"
    @leave-room="handleLeaveRoom"
  >
    <template #header>
      <GameHeader :phase="phase" @back-to-wizard="handleLeaveRoom" />
    </template>

    <template #rules>
      <ul>
        <li>The drawer is given a word and must draw it without speaking</li>
        <li>Guessers earn points based on speed — faster guesses score more</li>
        <li>First correct guess gets a bonus</li>
        <li>The drawer earns points per correct guess, scaled by time remaining</li>
        <li>Hints reveal extra letters (configurable)</li>
        <li>With Winners draw on, players who guessed can keep drawing to confuse the rest</li>
        <li>
          With Drawers set to Everyone, all draw their own word at once and guess each other's,
          either one drawing each or as many as they can
        </li>
        <li>Round ends when time runs out or all players guess correctly</li>
      </ul>
    </template>

    <PictionaryLobby
      v-if="phase === 'lobby'"
      :player-name="playerName"
      :player-color="playerColor"
      :is-host="isHost"
      :player-list="playerList"
      :room-id="roomId"
      :difficulty="difficulty"
      :total-rounds="totalRounds"
      :round-duration="roundDuration"
      :word-count="wordCount"
      :hint-count="hintCount"
      :guessers-draw="guessersDraw"
      :draw-mode="drawMode"
      :guess-limit="guessLimit"
      @update:player-name="playerName = $event"
      @update:player-color="handleColorChange"
      @update:difficulty="difficulty = $event"
      @update:total-rounds="totalRounds = $event"
      @update:round-duration="roundDuration = $event"
      @update:word-count="wordCount = $event"
      @update:hint-count="hintCount = $event"
      @update:guessers-draw="guessersDraw = $event"
      @update:draw-mode="drawMode = $event"
      @update:guess-limit="guessLimit = $event"
      @name-change="handleNameChange"
      @start-game="session.startRound()"
      @match-found="handleMatchFound"
      @leave-room="handleLeaveRoom"
    />

    <PictionaryChoosing
      v-else-if="phase === 'choosing'"
      :is-drawer="isDrawer"
      :drawer-id="round.drawerId"
      :choices="round.choices"
      :time-left="timeLeft"
      :player-list="playerList"
      @pick-word="handlePickWord"
    />

    <PictionaryEveryone
      v-else-if="phase === 'drawing' && drawMode === 'everyone'"
      ref="everyoneReference"
      :player-list="playerList"
      :local-peer-id="localPeerId"
      :words="round.words"
      :solves="solves"
      :guess-limit="guessLimit"
      :round-number="round.number"
      :total-rounds="totalRounds"
      :time-left="timeLeft"
      @stroke="handleStroke"
      @fill="handleFill"
      @undo="handleUndoRedo"
      @redo="handleUndoRedo"
      @clear="handleClear"
    />

    <PictionaryDrawing
      v-else-if="phase === 'drawing'"
      ref="drawingReference"
      :is-drawer="isDrawer"
      :can-draw="canDraw"
      :word="round.word"
      :masked-word="maskedWord"
      :round-number="round.number"
      :total-rounds="totalRounds"
      :time-left="timeLeft"
      @stroke="handleStroke"
      @fill="handleFill"
      @undo="handleUndoRedo"
      @redo="handleUndoRedo"
      @clear="handleClear"
    />

    <PictionaryIntermission
      v-else-if="phase === 'intermission'"
      :round-number="round.number"
      :total-rounds="totalRounds"
      :intermission-left="intermissionLeft"
      :player-list="playerList"
      :word="round.word"
    />

    <PictionarySummary
      v-else
      :player-list="playerList"
      :winner-id="winnerId"
      :is-host="isHost"
      @restart="session.restartGame()"
    />

    <template #sidebar>
      <MultiplayerSidebar
        :players="sidebarPlayers"
        :local-peer-id="localPeerId"
        :messages="messages"
        :chat-placeholder="isDrawer ? 'Drawer cannot chat' : 'Say something...'"
        :chat-disabled="isDrawer && phase === 'drawing'"
        :compact="drawMode === 'everyone' && phase === 'drawing'"
        :hide-scores="phase === 'drawing'"
        :hide-local-player="phase === 'drawing'"
        @send="session.broadcastChat($event)"
      />
    </template>
  </LobbyLayout>
</template>

<style scoped>
.pictionary {
  --pic-yellow: #ffd93d;
  --game-accent: var(--pic-yellow);
  --pic-pink: #ff6bcb;
  --pic-blue: #4ecdc4;
  --pic-orange: #ff8c42;
  --pic-purple: #a06cd5;
  --pic-green: #6bcf7f;

  background: var(--pic-bg);
  font-family: 'Comic Sans MS', 'Chalkboard SE', 'Marker Felt', cursive, system-ui;
}

@media (width <= 720px) {
  /* The canvases only need their own height, so the chat takes the rest instead of a gap. */
  .pictionary--shared-canvases.lobby-layout--chat-under.lobby-layout--chat-open {
    grid-template:
      'header' auto
      'main' minmax(0, max-content)
      'sidebar' minmax(8rem, 1fr) / minmax(0, 1fr);
  }
}
</style>
