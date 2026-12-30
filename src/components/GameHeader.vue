<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronLeft, Maximize, Minimize, Share2, Smartphone } from 'lucide-vue-next'
import { LobbyUIButton, LobbyUIConfirm } from '@/components/LobbyUI'
import GameSoundToggles from '@/components/GameSoundToggles.vue'
import { ROOM_ID_KEY } from '@/composables/useRoomId'
import { SHARE_PARAMETERS_KEY } from '@/composables/useShareParameters'
import { useFullscreen } from '@/composables/useFullscreen'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import '@/assets/styles/lobby-ui.scss'

const props = defineProps<{
  phase?: string
}>()

const emit = defineEmits<{
  backToWizard: []
  leaveDialog: [isOpen: boolean]
}>()

const router = useRouter()
const roomId = inject(ROOM_ID_KEY, undefined)

const shareParameters = inject(SHARE_PARAMETERS_KEY, undefined)

// The link is made only here: the game's options and the room, even a private one.
const buildShareLink = (): string => {
  const url = new URL(window.location.href)
  Object.entries({ ...shareParameters?.(), room: roomId?.value ?? '' }).forEach(([key, value]) =>
    url.searchParams.set(key, value)
  )
  return url.toString()
}

// A phone hands the link to the share sheet; elsewhere it goes to the clipboard.
const isPhone = (): boolean =>
  typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches

const copyShareLink = async (): Promise<void> => {
  const url = buildShareLink()
  if (!isPhone()) {
    await navigator.clipboard.writeText(url)
    return
  }
  // Closing the sheet rejects with an AbortError, which is a choice, not a failure.
  await navigator.share({ title: document.title, url }).catch((error: unknown) => {
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
  })
}
// The whole page goes fullscreen, so every game gets it without handing the header a stage.
const { isFullscreen, isFullscreenSupported, toggleFullscreen } = useFullscreen(
  ref(document.documentElement)
)
const fullscreenLabel = computed(() => (isFullscreen.value ? 'Exit fullscreen' : 'Fullscreen'))

// iPhone browsers all run Safari's engine, which refuses fullscreen for a page; only a site
// installed to the Home Screen opens without browser bars, so the player is told how.
const isInstalledApp = (navigator as Navigator & { standalone?: boolean }).standalone === true
const showInstallHint = computed(
  () => !isFullscreenSupported && /iPhone|iPod/.test(navigator.userAgent) && !isInstalledApp
)
const installHintOpen = ref(false)

const confirmOpen = ref(false)
// Sync, so a game hears the dialog close before it hears the player leave.
watch(confirmOpen, (isOpen) => emit('leaveDialog', isOpen), { flush: 'sync' })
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
    <LobbyUIButton
      v-if="isFullscreenSupported"
      variant="ghost"
      icon
      :title="fullscreenLabel"
      :aria-label="fullscreenLabel"
      @click="toggleFullscreen"
    >
      <Minimize v-if="isFullscreen" aria-hidden="true" />
      <Maximize v-else aria-hidden="true" />
    </LobbyUIButton>
    <LobbyUIButton
      v-if="showInstallHint"
      variant="ghost"
      icon
      title="Fullscreen on iPhone"
      aria-label="Fullscreen on iPhone"
      @click="installHintOpen = true"
    >
      <Smartphone aria-hidden="true" />
    </LobbyUIButton>
    <LobbyUIConfirm
      v-if="installHintOpen"
      message="iPhone cannot go fullscreen in a browser. In Safari tap Share, then Add to Home Screen, and open the game from its icon."
      confirm-label="Got it"
      cancel-label="Close"
      @confirm="installHintOpen = false"
      @cancel="installHintOpen = false"
    />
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
