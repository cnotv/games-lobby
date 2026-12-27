<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRoute } from 'vue-router'
import { Check, Pencil } from 'lucide-vue-next'
import type { ChatMessage } from '@webgamekit/chat'
import { PlayerAvatar } from '@/components/Avatar'
import { Chat } from '@/components/Chat'
import { GAME_LABELS } from '@/views/Games/Lobby/constants'
import { ROOM_ID_KEY } from '@/composables/useRoomId'
import type { GameType } from '@/types/lobby'
import '@/assets/styles/lobby-ui.scss'

export type MultiplayerPlayer = {
  id: string
  name: string
  color: string
  score: number
  isHost?: boolean
  isDrawer?: boolean
  isSolved?: boolean
  /** What the player has taken on in this room. */
  detail?: string
}

const props = defineProps<{
  players: MultiplayerPlayer[]
  localPeerId: string
  messages: ChatMessage[]
  chatPlaceholder?: string
  chatDisabled?: boolean
  /** Players in one wrapping row over a short chat, for a game that needs the room. */
  compact?: boolean
  hideScores?: boolean
  /** Leaves the local player out of the list, for a round where they need not read their own name. */
  hideLocalPlayer?: boolean
}>()

const route = useRoute()
const roomId = inject(ROOM_ID_KEY, undefined)
const gameTitle = computed(() => GAME_LABELS[route.meta.game as GameType] ?? '')
// A whole UUID is too long to read out to a friend; its first block is enough to tell rooms apart.
const roomCode = computed(() => roomId?.value.split('-')[0].toUpperCase() ?? '')

const emit = defineEmits<{
  send: [text: string]
}>()

const listedPlayers = computed(() =>
  props.hideLocalPlayer ? props.players.filter(({ id }) => id !== props.localPeerId) : props.players
)
</script>

<template>
  <aside class="multiplayer-sidebar" :class="{ 'multiplayer-sidebar--compact': compact }">
    <header v-if="!compact" class="multiplayer-sidebar__head">
      <h2 class="multiplayer-sidebar__title">{{ gameTitle }}</h2>
      <p v-if="roomCode" class="multiplayer-sidebar__room">Room {{ roomCode }}</p>
    </header>
    <div class="multiplayer-sidebar__players">
      <ul class="multiplayer-sidebar__player-list">
        <li
          v-for="player in listedPlayers"
          :key="player.id"
          class="multiplayer-sidebar__player"
          :class="{
            'multiplayer-sidebar__player--local': player.id === localPeerId,
            'multiplayer-sidebar__player--drawer': player.isDrawer
          }"
        >
          <PlayerAvatar
            class="multiplayer-sidebar__player-avatar"
            :player-id="player.id"
            :color="player.color"
          />
          <span class="multiplayer-sidebar__player-name">
            {{ player.name }}
            <span v-if="player.detail" class="multiplayer-sidebar__player-detail">{{
              player.detail
            }}</span>
          </span>
          <span v-if="player.isHost" class="multiplayer-sidebar__player-tag">(Host)</span>
          <Pencil v-if="player.isDrawer" class="lui-inline-icon" role="img" aria-label="Drawing" />
          <Check
            v-if="player.isSolved"
            class="lui-inline-icon multiplayer-sidebar__player-solved"
            role="img"
            aria-label="Solved"
          />
          <span v-if="!hideScores" class="multiplayer-sidebar__player-score">{{
            player.score
          }}</span>
        </li>
      </ul>
    </div>
    <div class="multiplayer-sidebar__chat">
      <Chat
        :messages="messages"
        :local-peer-id="localPeerId"
        :placeholder="chatPlaceholder"
        :disabled="chatDisabled"
        :compact="compact"
        @send="emit('send', $event)"
      />
    </div>
  </aside>
</template>

<style scoped>
.multiplayer-sidebar__head {
  flex-shrink: 0;
}

.multiplayer-sidebar__title {
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-medium);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
}

.multiplayer-sidebar__room {
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  opacity: 0.7;
}

.multiplayer-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  height: 100%;
  padding: var(--spacing-3);
  overflow: hidden;
  box-sizing: border-box;
}

.multiplayer-sidebar__players {
  display: flex;
  flex-direction: column;
  flex-shrink: 1;
  min-height: 0;
  max-height: 40%;
  overflow-y: auto;
}

.multiplayer-sidebar__player-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
}

.multiplayer-sidebar__player {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-1) var(--spacing-2);
  border: none;
  background-color: transparent;
  background-image: var(--lui-squiggle-faint);
  background-repeat: repeat-x;
  background-position: left bottom;
  background-size: var(--lui-squiggle-size);
  border-radius: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  font-weight: 700;
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
}

.multiplayer-sidebar__player--local {
  opacity: 0.8;
}

.multiplayer-sidebar__player--drawer {
  color: var(--lui-focus-color);
}

.multiplayer-sidebar__player-avatar {
  width: 3rem;
}

.multiplayer-sidebar__player-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.multiplayer-sidebar__player-detail {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: var(--lui-text-tiny);
  opacity: 0.6;
}

.multiplayer-sidebar__player-tag {
  font-size: var(--lui-text-tiny);
  font-weight: 600;
  opacity: 0.6;
  flex-shrink: 0;
}

.multiplayer-sidebar__player-solved {
  color: var(--lui-focus-color);
}

.multiplayer-sidebar__player-score {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  flex-shrink: 0;
}

.multiplayer-sidebar--compact {
  gap: var(--spacing-1);
  padding: var(--spacing-1) var(--spacing-2);
}

.multiplayer-sidebar--compact .multiplayer-sidebar__players {
  max-height: none;
  flex-shrink: 0;
}

.multiplayer-sidebar--compact .multiplayer-sidebar__player-list {
  flex-direction: row;
  flex-wrap: wrap;
  column-gap: var(--spacing-3);
}

.multiplayer-sidebar--compact .multiplayer-sidebar__player {
  padding: 0;
  background-image: none;
  gap: var(--spacing-1);
}

.multiplayer-sidebar--compact .multiplayer-sidebar__player-avatar {
  width: 1.5rem;
}

.multiplayer-sidebar--compact .multiplayer-sidebar__player-name {
  flex: none;
  max-width: 7em;
}

.multiplayer-sidebar--compact .multiplayer-sidebar__chat {
  min-height: 0;
}

.multiplayer-sidebar__chat {
  flex: 1;
  min-height: 14rem;
  max-height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
