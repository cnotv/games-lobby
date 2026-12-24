<script setup lang="ts">
import { onUnmounted } from 'vue'
import { PLAYER_COLORS } from '@/utils/playerProfile'
import type { LobbyPlayer } from '@/types/lobbyWizard'
import LobbyUIRow from './LobbyUIRow.vue'
import LobbyUINameInput from './LobbyUINameInput.vue'
import LobbyUIColorSwatches from './LobbyUIColorSwatches.vue'
import LobbyUIButton from './LobbyUIButton.vue'

defineProps<{
  playerName: string
  playerColor: string
  isHost: boolean
  playerList: LobbyPlayer[]
}>()

const emit = defineEmits<{
  'update:playerName': [value: string]
  'update:playerColor': [value: string]
  nameChange: []
  leaveRoom: []
}>()

const NAME_APPLY_DELAY_MS = 1000
let nameTimer: ReturnType<typeof setTimeout> | undefined

const handleNameInput = (name: string): void => {
  emit('update:playerName', name)
  clearTimeout(nameTimer)
  nameTimer = setTimeout(() => emit('nameChange'), NAME_APPLY_DELAY_MS)
}

onUnmounted(() => clearTimeout(nameTimer))
</script>

<template>
  <LobbyUIRow v-if="playerList.length > 1" label="Name">
    <LobbyUINameInput
      :model-value="playerName"
      :maxlength="20"
      placeholder="Your name"
      @update:model-value="handleNameInput"
      @change="emit('nameChange')"
      @blur="emit('nameChange')"
    />
  </LobbyUIRow>

  <LobbyUIRow v-if="playerList.length > 1" label="Color">
    <LobbyUIColorSwatches
      :model-value="playerColor"
      :colors="PLAYER_COLORS"
      @update:model-value="emit('update:playerColor', $event)"
    />
  </LobbyUIRow>

  <LobbyUIButton
    v-if="!isHost && playerList.length > 1"
    variant="ghost"
    class="lui-wizard-multiplayer__leave"
    @click="emit('leaveRoom')"
  >
    Leave room
  </LobbyUIButton>
</template>

<style scoped>
.lui-wizard-multiplayer__leave {
  align-self: flex-start;
}
</style>
