<script setup lang="ts">
import { ref, computed, watch, onMounted, inject, nextTick } from 'vue'
import { useGameLobby } from '@/composables/useGameLobby'
import { useOwnRoomIdOutOfUrl } from '@/composables/useRoomId'
import { useControlsMapperStore } from '@/stores/controlsMapper'
import { readStorage, writeStorage } from '@/utils/storage'
import {
  lobbyConfigStorageKey,
  omitConfigKey,
  pickRestorableValues,
  readSavedConfig,
  saveConfigValue,
  type SavedLobbyConfig
} from '@/utils/lobbyConfigMemory'
import { pickFreshProfile } from '@/utils/playerProfile'
import { LOBBY_PANEL_KEY } from '@/layout/lobbyPanel'
import type {
  LobbyConfigField,
  LobbyConfigValue,
  LobbyPendingRequest,
  LobbyPlayer
} from '@/types/lobbyWizard'
import type { ControlsMapperGameConfig } from '@/components/ControlsMapper/types'
import ControlsMapperConfig from '@/components/ControlsMapper/ControlsMapperConfig.vue'
import '@/assets/styles/lobby-ui.scss'
import LobbyUIButton from './LobbyUIButton.vue'
import LobbyUIOptionToggle from './LobbyUIOptionToggle.vue'
import LobbyUIFocusHint from './LobbyUIFocusHint.vue'
import LobbyUIWizardForm from './LobbyUIWizardForm.vue'
import LobbyUIWizardMultiplayer from './LobbyUIWizardMultiplayer.vue'
import LobbyUIWizardMatchmaking from './LobbyUIWizardMatchmaking.vue'
import LobbyUIPrivateToggle from './LobbyUIPrivateToggle.vue'
import LobbyUIRow from './LobbyUIRow.vue'
import { useLobbyWizardFocus } from './useLobbyWizardFocus'

const props = withDefaults(
  defineProps<{
    playerName: string
    playerColor: string
    isHost: boolean
    playerList: LobbyPlayer[]
    roomId: string
    matchmakerRoom: string
    configFields: LobbyConfigField[]
    controls?: ControlsMapperGameConfig
    /** Adds a stringed instrument to the Controls bindings, by this name, whose page is the `bass` slot. */
    stringDeviceLabel?: string
    /** Adds a tab that runs an action, `actionTab`, instead of showing a page of its own. */
    actionTabLabel?: string
    showResults?: boolean
    canStart?: boolean
    /** The game cannot be played alone, so its room starts open to others. */
    needsOthers?: boolean
  }>(),
  { canStart: true }
)

const emit = defineEmits<{
  'update:playerName': [value: string]
  'update:playerColor': [value: string]
  nameChange: []
  configChange: [key: string, value: LobbyConfigValue]
  startGame: []
  matchFound: [roomId: string]
  leaveRoom: []
  playAgain: []
  actionTab: []
}>()

const mapperStore = props.controls
  ? useControlsMapperStore(props.controls.gameId, props.controls.defaultMapping)
  : null

const ACTION_TAB = 'action'
type WizardTab = 'game' | 'controls'
const wizardTab = ref<WizardTab>('game')
const wizardTabOptions = computed(() => [
  { value: 'game', label: 'Game' },
  ...(props.controls ? [{ value: 'controls', label: 'Controls' }] : []),
  ...(props.actionTabLabel ? [{ value: ACTION_TAB, label: props.actionTabLabel }] : [])
])
const setWizardTab = (value: string) => {
  if (value === ACTION_TAB) emit('actionTab')
  else wizardTab.value = value as WizardTab
}

// The choice is kept per game. Until one is made, a game that can be played alone starts private.
const privacyKey = `lobby-private:${props.matchmakerRoom}`
const storedPrivacy = readStorage(privacyKey)
const isPrivate = ref(storedPrivacy === null ? !props.needsOthers : storedPrivacy === 'true')

// The host's options are kept per game and put back as the setup opens. A saved option waits until
// the form offers it, as some fields only appear once another is set.
const configKey = lobbyConfigStorageKey(props.matchmakerRoom)
const unrestoredConfig = ref<SavedLobbyConfig>(props.isHost ? readSavedConfig(configKey) : {})

const restoreSavedConfig = (): void => {
  pickRestorableValues(props.configFields, unrestoredConfig.value).forEach(([key, value]) => {
    unrestoredConfig.value = omitConfigKey(unrestoredConfig.value, key)
    emit('configChange', key, value)
  })
}

const handleConfigChange = (key: string, value: LobbyConfigValue): void => {
  unrestoredConfig.value = omitConfigKey(unrestoredConfig.value, key)
  saveConfigValue(configKey, key, value)
  emit('configChange', key, value)
}

watch(() => props.configFields, restoreSavedConfig)

const {
  isSearching,
  pendingRequests,
  startSearching,
  stopSearching,
  announceRoom,
  acceptRequest,
  ignoreRequest,
  displayName
} = useGameLobby({
  matchmakerRoom: props.matchmakerRoom,
  getRoomId: () => props.roomId,
  getPlayerName: () => props.playerName
})

const handleAccept = (entry: LobbyPendingRequest): void => {
  const gameRoomId = acceptRequest(entry)
  if (gameRoomId) emit('matchFound', gameRoomId)
}

const setRoomHidden = inject<((hidden: boolean) => void) | undefined>('setRoomHidden', undefined)

watch(isPrivate, (priv) => {
  writeStorage(privacyKey, String(priv))
  setRoomHidden?.(priv)
  if (priv) stopSearching()
  else startSearching()
})

// Only a room's host looks for more players, and takes that on if the role passes to them.
watch(
  () => props.isHost,
  (isHost) => {
    if (!isHost) stopSearching()
    else if (!isPrivate.value && !props.showResults) startSearching()
  }
)

watch(() => props.roomId, announceRoom)

// Two tabs of one browser share a saved profile. The guest takes a new one, so both can be told apart.
const isTwin = computed(
  () =>
    !props.isHost &&
    props.playerList.filter(
      (player) => player.name === props.playerName && player.color === props.playerColor
    ).length > 1
)
watch(
  isTwin,
  (twin) => {
    if (!twin) return
    const { name, color } = pickFreshProfile(props.playerList)
    emit('update:playerName', name)
    emit('update:playerColor', color)
  },
  { immediate: true }
)

const panel = inject(LOBBY_PANEL_KEY, undefined)

useOwnRoomIdOutOfUrl()

const wizardRoot = ref<HTMLElement | null>(null)
const multiplayerRoot = ref<HTMLElement | null>(null)
// With a layout around it, the header and the open chat panel are reached as the wizard is.
const focusRoots = (): (HTMLElement | null)[] =>
  panel
    ? [panel.header.value, wizardRoot.value, panel.isOpen.value ? multiplayerRoot.value : null]
    : [wizardRoot.value]
const MOUNT_DEBOUNCE_MS = 150
const readyForInput = ref(false)

// Ignore wizard navigation while a controls-binding capture is listening for input.
const isWizardInputBlocked = (): boolean => !readyForInput.value || mapperStore?.capturing === true

const { focusedHint, inputSource, jumpToAutofocus } = useLobbyWizardFocus(
  focusRoots,
  isWizardInputBlocked
)

onMounted(() => {
  restoreSavedConfig()
  setRoomHidden?.(isPrivate.value)
  if (!props.showResults && !isPrivate.value) startSearching()
  nextTick(() => jumpToAutofocus())
  setTimeout(() => {
    readyForInput.value = true
  }, MOUNT_DEBOUNCE_MS)
})
</script>

<template>
  <LobbyUIFocusHint :hint="focusedHint" :visible="inputSource === 'gamepad'" />

  <section ref="wizardRoot" class="lui-wizard">
    <div v-if="!showResults" class="lui-wizard__body">
      <div v-if="controls || actionTabLabel" class="lui-wizard__tabs" data-lui-row>
        <LobbyUIOptionToggle
          :model-value="wizardTab"
          :options="wizardTabOptions"
          @update:model-value="setWizardTab"
        />
      </div>

      <ControlsMapperConfig
        v-if="controls && wizardTab === 'controls'"
        :game-id="controls.gameId"
        :actions="controls.actions"
        :default-mapping="controls.defaultMapping"
        :faux-pad="controls.fauxPad"
        :string-device-label="stringDeviceLabel"
      >
        <template #bass>
          <slot name="bass" />
        </template>
      </ControlsMapperConfig>

      <template v-else>
        <LobbyUIWizardForm :config-fields="configFields" @config-change="handleConfigChange">
          <template #profile-extra>
            <slot name="profile-extra" />
          </template>
        </LobbyUIWizardForm>

        <LobbyUIRow label="Private">
          <LobbyUIPrivateToggle v-model="isPrivate" label="Private" />
        </LobbyUIRow>

        <LobbyUIWizardMatchmaking
          v-if="!isPrivate"
          :searching="isSearching"
          :requests="playerList.length > 1 ? [] : pendingRequests"
          :display-name="displayName"
          @accept="handleAccept"
          @ignore="ignoreRequest"
        />
      </template>

      <Teleport :to="panel?.element.value ?? 'body'" :disabled="!panel?.element.value">
        <div ref="multiplayerRoot" class="lui-wizard__multiplayer">
          <LobbyUIWizardMultiplayer
            :player-name="playerName"
            :player-color="playerColor"
            :is-host="isHost"
            :player-list="playerList"
            @update:player-name="emit('update:playerName', $event)"
            @update:player-color="emit('update:playerColor', $event)"
            @name-change="emit('nameChange')"
            @leave-room="emit('leaveRoom')"
          />
        </div>
      </Teleport>

      <div class="lui-wizard__nav" data-lui-row>
        <LobbyUIButton
          v-if="isHost"
          variant="cta"
          :autofocus="true"
          :disabled="props.canStart === false"
          @click="emit('startGame')"
        >
          Start
        </LobbyUIButton>
      </div>
    </div>

    <div v-else class="lui-wizard__results">
      <slot name="summary" />
      <div class="lui-wizard__nav lui-wizard__nav--results" data-lui-row>
        <LobbyUIButton variant="ghost" @click="emit('leaveRoom')">← Leave</LobbyUIButton>
        <LobbyUIButton variant="cta" @click="emit('playAgain')">Play Again</LobbyUIButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lui-wizard {
  grid-area: main;
  display: flex;
  flex-direction: column;
  align-items: stretch;

  /* Larger than the kit defaults so a setup page reads across the room, and shrunk on a short window so it still fits; Start keeps the default. */
  --lui-text-medium: clamp(1.6rem, min(4.2vw, 4vh), 2.9rem);
  --lui-text-small: clamp(1.15rem, min(3vw, 2.8vh), 2.1rem);
  --lui-text-tiny: clamp(0.95rem, min(2.2vw, 2.1vh), 1.6rem);
  --lui-text-micro: clamp(0.8rem, min(1.7vw, 1.6vh), 1.25rem);

  /* Fixed width so the wizard does not resize when switching tabs. */
  width: min(52rem, 100%);
  max-width: 100%;
}

.lui-wizard__body,
.lui-wizard__results {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  width: 100%;
  max-width: 52rem;
  margin: 0 auto;
  padding: var(--spacing-4);
  box-sizing: border-box;
}

/* Start sits at the foot of the page, however few options are above it. */
.lui-wizard__body {
  flex: 1;
}

/* Auto margins above the first row and above Start split the spare height, centring the options. */
.lui-wizard__body > :first-child,
.lui-wizard__body > .lui-wizard__nav {
  margin-top: auto;
}

.lui-wizard__multiplayer {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.lui-wizard__tabs {
  display: flex;
  gap: var(--spacing-2);
}

.lui-wizard__nav {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--spacing-2);
  padding-top: var(--spacing-3);
}

.lui-wizard__nav--results {
  justify-content: space-between;
}

@media (height <= 700px) {
  .lui-wizard__body {
    gap: var(--spacing-1);
    padding-block: var(--spacing-2);
  }
}

@media (width <= 720px) {
  .lui-wizard__body,
  .lui-wizard__results {
    padding: var(--spacing-3);
  }
}
</style>
