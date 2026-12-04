<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronLeft } from 'lucide-vue-next'
import { LobbyUIButton, LobbyUIConfirm } from '@/components/LobbyUI'
import GameSoundToggles from '@/components/GameSoundToggles.vue'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import '@/assets/styles/lobby-ui.scss'

const props = defineProps<{
  roomId?: string
  phase?: string
}>()

const emit = defineEmits<{
  copyLink: []
  backToWizard: []
}>()

const router = useRouter()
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
    <div v-if="roomId" class="game-header__room">
      <span class="game-header__room-label">Room:</span>
      <code class="game-header__room-id">{{ roomId.slice(0, 8) }}</code>
      <LobbyUIButton variant="primary" @click="emit('copyLink')">Copy link</LobbyUIButton>
    </div>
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

.game-header__room {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

/* On a phone the room takes a row of its own, after the icon buttons */
@media (width <= 720px) {
  .game-header__room {
    order: 1;
  }
}

.game-header__room-label {
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  font-weight: 700;
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
}

.game-header__room-id {
  font-family: var(--font-mono);
  font-size: var(--lui-text-tiny);
  padding: var(--spacing-1) var(--spacing-2);
  border: 1px solid var(--lui-stroke-faint);
  border-radius: var(--radius-sm);
  color: var(--lui-text-color);
  opacity: 0.8;
}
</style>
