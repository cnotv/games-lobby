<script setup lang="ts">
import { ref, computed, onMounted, watch, provide, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { FlaskConical, Users } from 'lucide-vue-next'
import {
  LobbyUINameInput,
  LobbyUIButton,
  LobbyUIKeyPill,
  LobbyUIPrivateToggle
} from '@/components/LobbyUI'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import { Chat } from '@/components/Chat'
import { AvatarEditor } from '@/components/Avatar'
import '@/assets/styles/game-ui.scss'
import '@/assets/styles/lobby-ui.scss'
import {
  loadProfile,
  saveProfile,
  randomPick,
  PLAYER_COLORS,
  NAME_ADJECTIVES,
  NAME_ANIMALS
} from '@/utils/playerProfile'
import { useLobbySession } from './useLobbySession'
import { createRoomId } from '@/composables/useRoomId'
import { useSquaresMultiplayerStore } from '@/stores/squaresMultiplayer'
import { usePictionaryStore } from '@/stores/pictionary'
import { useWordleMultiplayerStore } from '@/stores/wordleMultiplayer'
import { useMinigolfStore } from '@/stores/minigolf'
import { useBubbleShooterStore } from '@/stores/bubbleShooter'
import { useRhythmGameStore } from '@/stores/rhythmGame'
import { useMarbleMadnessStore } from '@/stores/marbleMadness'
import { useMarbleEditorStore } from '@/stores/marbleEditor'
import { useRockRunnerStore } from '@/stores/rockRunner'
import { useWordRunnerStore } from '@/stores/wordRunner'
import { useTriviaStore } from '@/stores/trivia'
import LobbyPresence from './LobbyPresence.vue'
import LobbyRoomList from './LobbyRoomList.vue'
import { useAvatarStore } from '@/stores/avatar'
import { useLobbyStore } from '@/stores/lobby'
import type { GameType, LobbyRoom } from '@/types/lobby'
import { GAME_LABELS, GAME_TYPES, GAME_COMPONENTS } from './constants'
import { pickableGames } from './labGames'

const FONT_FACE = '1em "Darumadrop One"'
const FONT_TIMEOUT_MS = 3000

const fontReady = ref(false)

// The timeout keeps a stalled font request from leaving the page blank.
const loadLobbyFont = async (): Promise<void> => {
  await Promise.race([
    document.fonts.load(FONT_FACE).catch(() => []),
    new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS))
  ])
  fontReady.value = true
}

const route = useRoute()
const router = useRouter()

const gameStores: Record<GameType, { playerList: { id: string; name: string; color: string }[] }> =
  {
    Pictionary: usePictionaryStore(),
    SquaresMultiplayer: useSquaresMultiplayerStore(),
    WordleMultiplayer: useWordleMultiplayerStore(),
    Minigolf: useMinigolfStore(),
    BubbleShooter: useBubbleShooterStore(),
    RhythmGame: useRhythmGameStore(),
    MarbleMadness: useMarbleMadnessStore(),
    MarbleEditor: useMarbleEditorStore(),
    RockRunner: useRockRunnerStore(),
    WordRunner: useWordRunnerStore(),
    TiltMaze: { playerList: [] },
    Trivia: useTriviaStore()
  }

const stored = loadProfile()
const playerName = ref(stored?.name ?? `${randomPick(NAME_ADJECTIVES)} ${randomPick(NAME_ANIMALS)}`)
const playerColor = ref(stored?.color ?? randomPick(PLAYER_COLORS))

const {
  localPeerId,
  ownRoom,
  init,
  sendChat,
  updateProfile,
  createRoom,
  closeRoom,
  toggleRoomVisibility,
  updateRoomPlayers
} = useLobbySession(playerName.value, playerColor.value)

const ownRoomId = computed(() => ownRoom.value?.id ?? null)

provide('setRoomHidden', (hidden: boolean) => {
  if (ownRoom.value && ownRoom.value.isHidden !== hidden) {
    toggleRoomVisibility()
  }
})
// Kept in the query so a link can open the lobby straight onto the lab games.
const LAB_STORAGE_KEY = 'lobby-show-lab'
const readStoredLab = (): boolean => {
  try {
    return window.localStorage.getItem(LAB_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}
// The query wins so a shared link still opens the lab; otherwise the last choice holds, which
// is what keeps the switch where it was after a game or a reload.
const storedLab = ref(readStoredLab())
const showLab = computed(() => route.query.experimental !== undefined || storedLab.value)
const setShowLab = (enabled: boolean): void => {
  storedLab.value = enabled
  try {
    window.localStorage.setItem(LAB_STORAGE_KEY, enabled ? '1' : '0')
  } catch {
    // Private mode: the choice then lasts only until the page closes.
  }
  const query = Object.fromEntries(
    Object.entries(route.query).filter(([key]) => key !== 'experimental')
  )
  router.replace({ query: enabled ? { ...query, experimental: '1' } : query })
}
const shownGames = computed(() => pickableGames(showLab.value))
const screenshotUrl = (game: GameType): string => `${import.meta.env.BASE_URL}og/games/${game}.jpg`
const activeGame = computed(() => GAME_TYPES.find((game) => game === route.meta.game))
const activeComponent = computed(() =>
  activeGame.value ? GAME_COMPONENTS[activeGame.value] : null
)
const gamePlayerList = computed(() =>
  activeGame.value ? gameStores[activeGame.value].playerList : []
)

watch(
  gamePlayerList,
  (players) => {
    if (!ownRoom.value) return
    updateRoomPlayers(players.map((p) => ({ id: p.id, name: p.name, color: p.color })))
  },
  { deep: true }
)

// Accepting a match moves the player to another room, so the one they advertised is gone
watch(
  () => route.query.room,
  (roomId) => {
    if (activeGame.value && roomId && ownRoom.value && ownRoom.value.id !== roomId) closeRoom()
  }
)

// Auto-close own lobby room when navigating away from a game
watch(activeGame, (game, previous) => {
  if (previous && !game) {
    closeRoom()
    const fresh = loadProfile()
    if (fresh) {
      playerName.value = fresh.name
      playerColor.value = fresh.color
      updateProfile(fresh.name, fresh.color)
    }
  }
})

onMounted(() => {
  saveProfile(playerName.value, playerColor.value)
  init()
  loadLobbyFont()
})

const openSettings = async (): Promise<void> => {
  profileOpen.value = true
  await nextTick()
  const nameInput = lobbyRoot.value?.querySelector<HTMLInputElement>('.lobby__profile input')
  const row = nameInput?.closest<HTMLElement>('[data-nav-row]')
  if (!nameInput || !row) return
  focusRow.value = queryRows().indexOf(row)
  focusCol.value = 0
  nameInput.focus()
}

const handleNameCommit = (): void => {
  saveProfile(playerName.value, playerColor.value)
  updateProfile(playerName.value, playerColor.value)
}

const handleColorPick = (color: string): void => {
  playerColor.value = color
  saveProfile(playerName.value, playerColor.value)
  updateProfile(playerName.value, playerColor.value)
}

const pickGame = (game: GameType): void => {
  const roomId = createRoomId()
  const room: LobbyRoom = {
    id: roomId,
    name: `${playerName.value}'s room`,
    game,
    hostId: localPeerId.value,
    hostName: playerName.value,
    players: [{ id: localPeerId.value, name: playerName.value, color: playerColor.value }],
    isHidden: false,
    createdAt: Date.now()
  }
  createRoom(room)
  router.replace({ path: `/games/${game}`, query: { room: roomId } })
}

const handleJoin = (room: LobbyRoom): void => {
  if (ownRoom.value) closeRoom()
  router.replace({ path: `/games/${room.game}`, query: { room: room.id } })
}

const avatarStore = useAvatarStore()
const lobbyStore = useLobbyStore()
const {
  players: lobbyPlayers,
  rooms: lobbyRooms,
  messages: lobbyMessages
} = storeToRefs(lobbyStore)
const onlineCount = computed(() => Object.keys(lobbyPlayers.value).length)
const roomCount = computed(() => Object.keys(lobbyRooms.value).length)
// Players in the open rooms of each game.
const playerCounts = computed(() =>
  Object.values(lobbyRooms.value)
    .filter((room) => !room.isHidden)
    .reduce<Partial<Record<GameType, number>>>(
      (counts, room) => ({
        ...counts,
        [room.game]: (counts[room.game] ?? 0) + room.players.length
      }),
      {}
    )
)
const hasOtherPlayers = computed(() => onlineCount.value > 1)

const profileOpen = ref(false)
const presenceOpen = ref(false)
const roomsOpen = ref(false)

const lobbyRoot = ref<HTMLElement | null>(null)
const focusRow = ref(0)
const focusCol = ref(0)

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]'

const queryRows = (): HTMLElement[] => {
  if (!lobbyRoot.value) return []
  return [...lobbyRoot.value.querySelectorAll<HTMLElement>('[data-nav-row]')].filter(
    (row) => row.querySelectorAll(FOCUSABLE_SELECTOR).length > 0
  )
}

const queryFocusables = (row: HTMLElement): HTMLElement[] => [
  ...row.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
]

const applyFocus = (): void => {
  const rows = queryRows()
  const row = rows[focusRow.value]
  if (!row) return
  const items = queryFocusables(row)
  const target = items[Math.min(focusCol.value, items.length - 1)]
  target?.focus()
}

const isTextInput = (element: Element | null): boolean =>
  element instanceof HTMLInputElement &&
  new Set(['text', 'number', 'email', 'password']).has(element.type)

const CARD_SELECTOR = '.lobby__game-card'

const queryCards = (): HTMLElement[] =>
  lobbyRoot.value ? [...lobbyRoot.value.querySelectorAll<HTMLElement>(CARD_SELECTOR)] : []

const centerOf = (element: HTMLElement): { x: number; y: number } => {
  const box = element.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

// Cards wrap onto several visual rows inside one nav row, so vertical moves follow the layout:
// the nearest card in the chosen direction, preferring the one most directly above or below.
const findCardVertically = (current: HTMLElement, direction: 1 | -1): HTMLElement | undefined => {
  const from = centerOf(current)
  const rowGap = current.getBoundingClientRect().height / 2
  return queryCards()
    .map((card) => ({ card, center: centerOf(card) }))
    .filter(({ center }) => (center.y - from.y) * direction > rowGap)
    .sort(
      (first, second) =>
        Math.abs(first.center.y - from.y) - Math.abs(second.center.y - from.y) ||
        Math.abs(first.center.x - from.x) - Math.abs(second.center.x - from.x)
    )[0]?.card
}

const moveBetweenCards = (direction: 1 | -1): boolean => {
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || !active.matches(CARD_SELECTOR)) return false
  const target = findCardVertically(active, direction)
  if (!target) return false
  focusCol.value = queryCards().indexOf(target)
  target.focus()
  return true
}

const handleNavUp = (rows: HTMLElement[]): void => {
  if (moveBetweenCards(-1)) return
  focusRow.value = Math.max(0, focusRow.value - 1)
  focusCol.value = 0
  applyFocus()
  rows.length // suppress unused-param warning
}

const handleNavDown = (rows: HTMLElement[]): void => {
  if (moveBetweenCards(1)) return
  focusRow.value = Math.min(rows.length - 1, focusRow.value + 1)
  focusCol.value = 0
  applyFocus()
}

const handleNavLeft = (rows: HTMLElement[]): void => {
  if (!rows[focusRow.value]) return
  focusCol.value = Math.max(0, focusCol.value - 1)
  applyFocus()
}

const handleNavRight = (rows: HTMLElement[]): void => {
  const row = rows[focusRow.value]
  if (!row) return
  focusCol.value = Math.min(queryFocusables(row).length - 1, focusCol.value + 1)
  applyFocus()
}

useMenuNavigation((action, source) => {
  if (activeComponent.value) return
  const rows = queryRows()
  if (!rows.length) return
  const active = document.activeElement
  if (isTextInput(active) && (action === 'left' || action === 'right')) return

  const handlers: Partial<Record<typeof action, () => void>> = {
    up: () => handleNavUp(rows),
    down: () => handleNavDown(rows),
    left: () => handleNavLeft(rows),
    right: () => handleNavRight(rows),
    activate: () => {
      // Enter already clicks a focused button by itself; a second click would step twice.
      if (source === 'keyboard' && active instanceof HTMLButtonElement) return
      if (active instanceof HTMLElement && !isTextInput(active)) active.click()
    },
    cancel: () => (active as HTMLElement | null)?.blur?.()
  }
  handlers[action]?.()
})

onMounted(async () => {
  await nextTick()
  await nextTick()
  focusRow.value = Math.max(
    0,
    queryRows().findIndex((row) => row.querySelector(CARD_SELECTOR))
  )
  applyFocus()
})
</script>

<template>
  <div
    ref="lobbyRoot"
    class="lobby"
    :class="{
      'lobby--in-game': !!activeComponent,
      'lobby--ready': fontReady,
      'lobby--no-sidebar': !activeComponent && !hasOtherPlayers
    }"
  >
    <!-- Main content area -->
    <main class="lobby__main">
      <div v-if="activeGame && activeComponent" class="lobby__game-embed">
        <h1 class="lobby__title">{{ GAME_LABELS[activeGame] }}</h1>
        <component :is="activeComponent" />
      </div>

      <div v-else class="lobby__picker">
        <header class="lobby__picker-header">
          <h1 class="lobby__picker-label">Pick a game to create a room</h1>
          <div class="lobby__lab" data-nav-row>
            <span class="lobby__lab-label" aria-hidden="true" @click="setShowLab(!showLab)">
              <FlaskConical class="lobby__lab-icon" />
              Lab
            </span>
            <LobbyUIPrivateToggle
              :model-value="showLab"
              label="Lab"
              @update:model-value="setShowLab"
            />
          </div>
        </header>
        <div class="lobby__picker-body">
          <div class="lobby__picker-games" data-nav-row>
            <button
              v-for="game in shownGames"
              :key="game"
              class="lobby__game-card"
              type="button"
              @click="pickGame(game)"
            >
              <img
                class="lobby__game-shot"
                :src="screenshotUrl(game)"
                :alt="`${GAME_LABELS[game]} screenshot`"
                loading="lazy"
                width="1200"
                height="630"
              />
              <span
                v-if="playerCounts[game]"
                class="lobby__game-players"
                role="img"
                :aria-label="`${playerCounts[game]} playing`"
              >
                <Users class="lobby__game-players-icon" />
                {{ playerCounts[game] }}
              </span>
              <span class="lobby__game-name">{{ GAME_LABELS[game] }}</span>
            </button>
          </div>
          <div v-if="hasOtherPlayers" data-nav-row>
            <LobbyUIButton variant="ghost" size="sm" @click="openSettings">
              Settings
              <LobbyUIKeyPill :keyboard="['Enter']" :gamepad="['A']" />
            </LobbyUIButton>
          </div>
        </div>
      </div>
    </main>

    <!-- Sidebar — hidden when a game is active -->
    <aside v-if="!activeComponent && hasOtherPlayers" class="lobby__sidebar">
      <!-- Profile -->
      <div class="lobby__section" :class="{ 'lobby__section--collapsed': !profileOpen }">
        <button
          class="lobby__section-toggle"
          data-nav-row
          type="button"
          @click="profileOpen = !profileOpen"
        >
          <span class="lobby__section-label">Profile</span>
          <span
            class="lobby__section-chevron"
            :class="{ 'lobby__section-chevron--open': profileOpen }"
            >›</span
          >
        </button>
        <div v-show="profileOpen" class="lobby__profile">
          <div data-nav-row>
            <LobbyUINameInput
              :model-value="playerName"
              :maxlength="20"
              placeholder="Your name"
              @update:model-value="playerName = $event"
              @change="handleNameCommit"
              @blur="handleNameCommit"
            />
          </div>
          <AvatarEditor
            :avatar="avatarStore.avatar"
            :color="playerColor"
            @update:avatar="avatarStore.setAvatar"
            @update:color="handleColorPick"
          />
        </div>
      </div>

      <!-- Presence -->
      <div class="lobby__section" :class="{ 'lobby__section--collapsed': !presenceOpen }">
        <button
          class="lobby__section-toggle"
          data-nav-row
          type="button"
          @click="presenceOpen = !presenceOpen"
        >
          <span class="lobby__section-label">Online ({{ onlineCount }})</span>
          <span
            class="lobby__section-chevron"
            :class="{ 'lobby__section-chevron--open': presenceOpen }"
            >›</span
          >
        </button>
        <div v-show="presenceOpen">
          <LobbyPresence :local-peer-id="localPeerId" />
        </div>
      </div>

      <!-- Rooms -->
      <div class="lobby__section" :class="{ 'lobby__section--collapsed': !roomsOpen }">
        <button
          class="lobby__section-toggle"
          data-nav-row
          type="button"
          @click="roomsOpen = !roomsOpen"
        >
          <span class="lobby__section-label">Rooms ({{ roomCount }})</span>
          <span
            class="lobby__section-chevron"
            :class="{ 'lobby__section-chevron--open': roomsOpen }"
            >›</span
          >
        </button>
        <div v-show="roomsOpen">
          <LobbyRoomList
            :local-peer-id="localPeerId"
            :own-room-id="ownRoomId"
            @join="handleJoin"
            @toggle="toggleRoomVisibility"
          />
        </div>
      </div>

      <!-- Chat -->
      <div class="lobby__chat">
        <Chat
          :messages="lobbyMessages"
          :local-peer-id="localPeerId"
          placeholder="Say something..."
          @send="sendChat"
        />
      </div>
    </aside>
  </div>
</template>

<style scoped>
.lobby {
  display: grid;
  grid-template-columns: 1fr 280px;
  grid-template-areas: 'main sidebar';
  height: 100dvh;
  box-sizing: border-box;
  overflow: hidden;
  background: var(--lb-bg);
  font-family: var(--lui-font);

  /* Not 0: a fully transparent page paints nothing, and Lighthouse then reports no first contentful paint. */
  opacity: 0.01;
  transition: opacity 0.4s ease;
}

.lobby--ready {
  opacity: 1;
}

.lobby--in-game,
.lobby--no-sidebar {
  grid-template-columns: 1fr;
  grid-template-areas: 'main';
}

.lobby__main {
  grid-area: main;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* Read by screen readers and search engines; each game draws its own header */
.lobby__title {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Game picker */
.lobby__picker {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding-top: var(--nav-height);
}

/* Stays put while the list scrolls beneath it. */
.lobby__picker-header {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--lb-bg);
}

.lobby__picker-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-4);
  padding: var(--spacing-4);
}

.lobby__picker-label {
  grid-column: 2;
  margin: 0;
  text-align: center;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  font-weight: 700;
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.lobby__lab {
  grid-column: 3;
  justify-self: end;
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

.lobby__lab-label {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  font-weight: 900;
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  cursor: pointer;
  user-select: none;
}

.lobby__lab-icon {
  width: 1.2em;
  height: 1.2em;
  filter: drop-shadow(2px 2px 0 #000);
}

/* Tiles grow from 14x10rem to twice that, then the grid centres; past the minimums the body scrolls. */
.lobby__picker-games {
  flex: 1 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 28rem));
  grid-auto-rows: minmax(10rem, 20rem);
  justify-content: center;
  align-content: center;
  gap: var(--spacing-4);
  width: 100%;
}

.lobby__game-card {
  position: relative;
  container-type: inline-size;
  overflow: hidden;
  padding: 0;
  border: 3px solid transparent;
  border-radius: 1.25rem;
  background: transparent;
  cursor: pointer;
  transition: transform 0.1s ease;
  touch-action: manipulation;
}

.lobby__game-card:hover,
.lobby__game-card:focus,
.lobby__game-card:focus-visible {
  outline: none;
  transform: translate(-2px, -2px);
  color: var(--lui-focus-color);
}

.lobby__game-card:hover .lobby__game-name,
.lobby__game-card:focus .lobby__game-name,
.lobby__game-card:focus-visible .lobby__game-name {
  color: var(--lui-focus-color);
}

.lobby__game-shot {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.lobby__game-players {
  position: absolute;
  top: var(--spacing-2);
  right: var(--spacing-3);
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
  font-family: var(--lui-font);
  font-size: var(--lui-text-tile);
  font-weight: 900;
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
}

.lobby__game-players-icon {
  width: 0.9em;
  height: 0.9em;
  filter: var(--lui-icon-shadow);
}

.lobby__game-name {
  position: absolute;
  inset: auto 0 0;
  padding: 8cqw 3cqw 3cqw;
  background: linear-gradient(transparent, rgb(0 0 0 / 0.65));
  font-family: var(--lui-font);
  font-size: var(--lui-text-tile);
  font-weight: 900;
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

/* Picker and embedded game slide up on mount */
.lobby__picker,
.lobby__game-embed {
  animation: slide-up 0.28s ease both;
}

/* Embedded game */
.lobby__game-embed {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

/* Sidebar */
.lobby__sidebar {
  grid-area: sidebar;
  display: flex;
  flex-direction: column;
  overflow: hidden auto;
  background: transparent;
  padding-top: var(--nav-height);
  border-left: 2px solid var(--lui-stroke-faint);
  animation: slide-from-right 0.32s ease both;
}

.lobby__section {
  flex-shrink: 0;
  border-bottom: 2px solid var(--lui-stroke-faint);
}

.lobby__section-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-2) var(--spacing-3);
  background: none;
  border: none;
  cursor: pointer;
  font-family: var(--lui-font);
  gap: var(--spacing-2);
  color: var(--lui-text-color);
  transition: color 0.1s ease;
}

.lobby__section-toggle:hover,
.lobby__section-toggle:focus,
.lobby__section-toggle:focus-visible {
  outline: none;
  color: var(--lui-focus-color);
}

.lobby__section-label {
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  font-weight: 800;
  color: inherit;
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.lobby__section-chevron {
  font-size: var(--lui-text-small);
  color: inherit;
  opacity: 0.6;
  transition: transform 0.15s ease;
  transform: rotate(90deg);
  display: inline-block;
}

.lobby__section-chevron--open {
  transform: rotate(270deg);
}

.lobby__profile {
  padding: 0 var(--spacing-3) var(--spacing-2);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

/* Keeps room to read once the sections above are open; the sidebar scrolls instead. */
.lobby__chat {
  flex: 1 0 10rem;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

@media (width <= 720px) {
  .lobby {
    grid-template-columns: 1fr;
    grid-template-areas: 'main' 'sidebar';
    grid-template-rows: 1fr auto;
  }

  .lobby--in-game {
    grid-template-rows: auto 1fr;
  }

  .lobby--no-sidebar {
    grid-template-rows: 1fr;
  }

  .lobby__sidebar {
    max-height: 50dvh;
    padding-top: 0;
    border-left: none;
    border-top: 2px solid var(--lui-stroke-faint);
  }

  .lobby__picker-games {
    gap: var(--spacing-3);
    grid-template-columns: repeat(auto-fit, minmax(9rem, 18rem));
    grid-auto-rows: minmax(8rem, 16rem);
  }
}
</style>
