<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronLeft, Share2 } from 'lucide-vue-next'
import { LobbyUIButton, LobbyUIConfirm } from '@/components/LobbyUI'
import GameSoundToggles from '@/components/GameSoundToggles.vue'
import { ROOM_ID_KEY } from '@/composables/useRoomId'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import '@/assets/styles/lobby-ui.scss'

const props = defineProps<{
  phase?: string
}>()

const emit = defineEmits<{
  backToWizard: []
}>()

const router = useRouter()
const roomId = inject(ROOM_ID_KEY, undefined)

// The address carries the game and its picked options; the room is added even while private.
const copyShareLink = async (): Promise<void> => {
  const url = new URL(window.location.href)
  url.searchParams.set('room', roomId?.value ?? '')
  await navigator.clipboard.writeText(url.toString())
}
const confirmOpen = ref(false)
const backLabel = computed(() =>
  props.phase && props.phase !== 'lobby' ? 'Back to the game start' : 'Back to the lobby'
)

const navigateBack = (): void => {
  confirmOpen.value = false
  // Inside a game the button steps back to the game's own start screen; only
  // from that screen does it leave for the lobby.
  if (props.phase && props.phase !== 'lobby') {
    emit('backToWizard')
    return
  }
  router.replace('/')
}

// Mid-game (any phase but the lobby wizard) leaving is destructive, so the
// button asks first; from the wizard it navigates straight away.
const handleBack = (): void => {
  if (props.phase && props.phase !== 'lobby') {
    confirmOpen.value = true
    return
  }
  navigateBack()
}

useMenuNavigation((action) => {
  if (action === 'cancel') handleBack()
})
</script>

<template>
  <header class="game-header">
    <LobbyUIButton
      variant="ghost"
      icon
      :title="backLabel"
      :aria-label="backLabel"
      @click="handleBack"
    >
      <ChevronLeft aria-hidden="true" />
    </LobbyUIButton>
    <GameSoundToggles />
    <LobbyUIButton
      v-if="roomId"
      variant="ghost"
      icon
      title="Share link"
      aria-label="Share link"
      @click="copyShareLink"
    >
      <Share2 aria-hidden="true" />
    </LobbyUIButton>
    <LobbyUIConfirm
      v-if="confirmOpen"
      message="Leave the game?"
      confirm-label="Leave"
      cancel-label="Stay"
      @confirm="navigateBack"
      @cancel="confirmOpen = false"
    />
  </header>
</template>

<style scoped>
.game-header {
  display: contents;
}
</style>
