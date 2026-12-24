<script setup lang="ts">
import { onUnmounted } from 'vue'
import AvatarEditor from '@/components/Avatar/AvatarEditor.vue'
import { useAvatarStore } from '@/stores/avatar'
import type { LobbyPlayer } from '@/types/lobbyWizard'
import LobbyUIRow from './LobbyUIRow.vue'
import LobbyUINameInput from './LobbyUINameInput.vue'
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

const avatarStore = useAvatarStore()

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
  <LobbyUIRow label="Name">
    <LobbyUINameInput
      :model-value="playerName"
      :maxlength="20"
      placeholder="Your name"
      @update:model-value="handleNameInput"
      @change="emit('nameChange')"
      @blur="emit('nameChange')"
    />
  </LobbyUIRow>

  <AvatarEditor
    :avatar="avatarStore.avatar"
    :color="playerColor"
    @update:avatar="avatarStore.setAvatar"
    @update:color="emit('update:playerColor', $event)"
  />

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
