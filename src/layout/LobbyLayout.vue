<script setup lang="ts">
import { ref, computed, watch, provide, useSlots } from 'vue'
import { CircleQuestionMark, Users, X } from 'lucide-vue-next'
import type { ChatMessage } from '@webgamekit/chat'
import { LobbyUIButton, LobbyUIConfirm } from '@/components/LobbyUI'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import { LOBBY_PANEL_KEY } from './lobbyPanel'
import '@/assets/styles/lobby-ui.scss'

const props = withDefaults(
  defineProps<{
    phase: string
    sidebarWidth?: string
    mainPlacement?: 'fill' | 'center'
    /** The room's chat, watched for what arrives while the panel is closed. */
    messages?: ChatMessage[]
    localPeerId?: string
    /** For a game played through its chat: opens the panel when play begins, under the game on a phone. */
    openChatInPlay?: boolean
  }>(),
  {
    sidebarWidth: '440px',
    mainPlacement: 'center',
    messages: () => [],
    localPeerId: ''
  }
)

const slots = useSlots()
const hasChat = computed(() => !!slots.sidebar)
const chatOpen = ref(false)
const headerElement = ref<HTMLElement | null>(null)
const panelElement = ref<HTMLElement | null>(null)

provide(LOBBY_PANEL_KEY, {
  element: panelElement,
  header: headerElement,
  isOpen: chatOpen
})

const lastReadId = ref<string>()
const unreadMessages = computed(() =>
  props.messages
    .slice(props.messages.findIndex((message) => message.id === lastReadId.value) + 1)
    .filter(
      (message) => (message.kind ?? 'user') === 'user' && message.senderId !== props.localPeerId
    )
)

watch([chatOpen, () => props.messages.at(-1)?.id], ([open, latestId]) => {
  if (open) lastReadId.value = latestId
})

const chatAlert = computed(() => {
  if (chatOpen.value) return ''
  const latest = unreadMessages.value.at(-1)
  return latest ? `${latest.senderName}: ${latest.text}` : ''
})

watch(
  () => props.phase,
  (phase) => {
    if (props.openChatInPlay && phase !== 'lobby') chatOpen.value = true
  }
)

const hasRules = computed(() => !!slots.rules)
const rulesOpen = ref(false)
const confirmOpen = ref(false)

const emit = defineEmits<{ leaveRoom: []; leaveDialog: [isOpen: boolean] }>()
// Sync, so a game hears the dialog close before it hears the player leave.
watch(confirmOpen, (isOpen) => emit('leaveDialog', isOpen), { flush: 'sync' })

const requestLeave = (): void => {
  if (props.phase === 'lobby') {
    emit('leaveRoom')
  } else {
    confirmOpen.value = true
  }
}

const confirmLeave = (): void => {
  confirmOpen.value = false
  emit('leaveRoom')
}

const cancelLeave = (): void => {
  confirmOpen.value = false
}

useMenuNavigation((action) => {
  if (action === 'cancel') {
    if (rulesOpen.value) {
      rulesOpen.value = false
    } else if (chatOpen.value) {
      chatOpen.value = false
    } else {
      requestLeave()
    }
  }
})

defineExpose({ requestLeave })

const layoutStyle = computed(() => ({
  '--ll-columns': chatOpen.value ? `1fr ${props.sidebarWidth}` : '1fr',
  '--ll-areas': chatOpen.value ? "'header header' 'main sidebar'" : "'header' 'main'"
}))
</script>

<template>
  <main
    class="lobby-layout"
    :class="[
      `lobby-layout--${phase}`,
      {
        'lobby-layout--chat-open': chatOpen,
        'lobby-layout--chat-under': openChatInPlay && phase !== 'lobby'
      }
    ]"
    :style="layoutStyle"
  >
    <div ref="headerElement" class="lobby-layout__header">
      <slot name="header" />
      <LobbyUIButton
        v-if="hasRules"
        variant="ghost"
        icon
        title="Show the rules"
        aria-label="Show the rules"
        :aria-expanded="rulesOpen"
        @click="rulesOpen = !rulesOpen"
      >
        <CircleQuestionMark aria-hidden="true" />
      </LobbyUIButton>
      <div v-if="hasChat" class="lobby-layout__chat-toggle" data-lui-row>
        <LobbyUIButton
          variant="ghost"
          icon
          :title="chatOpen ? 'Close multiplayer' : 'Open multiplayer'"
          :aria-label="chatOpen ? 'Close multiplayer' : 'Open multiplayer'"
          :aria-expanded="chatOpen"
          @click="chatOpen = !chatOpen"
        >
          <Users aria-hidden="true" />
        </LobbyUIButton>
        <span role="status">
          <span v-if="chatAlert" class="lobby-layout__chat-alert" role="img" :aria-label="chatAlert"
            >!</span
          >
        </span>
      </div>
      <Transition name="ll-rules">
        <div v-if="rulesOpen" class="lobby-layout__rules-panel lui-panel">
          <LobbyUIButton
            variant="ghost"
            icon
            class="lobby-layout__rules-close"
            title="Close the rules"
            aria-label="Close the rules"
            @click="rulesOpen = false"
          >
            <X aria-hidden="true" />
          </LobbyUIButton>
          <slot name="rules" />
        </div>
      </Transition>
    </div>
    <div
      class="lobby-layout__main"
      :class="{ 'lobby-layout__main--center': mainPlacement === 'center' }"
    >
      <slot />
    </div>
    <div v-if="hasChat" v-show="chatOpen" class="lobby-layout__sidebar lui-panel">
      <div ref="panelElement" class="lobby-layout__panel" />
      <slot name="sidebar" />
    </div>

    <LobbyUIConfirm
      v-if="confirmOpen"
      message="Leave the game?"
      confirm-label="Leave"
      cancel-label="Stay"
      @confirm="confirmLeave"
      @cancel="cancelLeave"
    />
  </main>
</template>

<style scoped>
.lobby-layout {
  touch-action: manipulation;
  display: grid;
  grid-template-columns: var(--ll-columns);
  grid-template-areas: var(--ll-areas);
  grid-template-rows: auto minmax(0, 1fr);
  padding: var(--spacing-3);
  padding-top: calc(var(--nav-height) + var(--spacing-3));
  gap: var(--spacing-3);
  height: 100dvh;
  box-sizing: border-box;
  overflow: hidden;
}

.lobby-layout--lobby {
  overflow-y: auto;
}

.lobby-layout__header {
  grid-area: header;
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  position: relative;
}

.lobby-layout__rules-panel {
  position: absolute;
  top: calc(100% + var(--spacing-2));
  left: 0;
  z-index: var(--z-overlay, 100);
  background: var(--lui-tile);
  border: var(--lui-case-width) solid var(--lui-case);
  border-radius: var(--lui-radius-case);
  padding: var(--spacing-3);
  min-width: 18rem;
  max-width: 24rem;
}

.lobby-layout__rules-close {
  position: absolute;
  top: var(--spacing-1);
  right: var(--spacing-1);
}

.lobby-layout__main {
  grid-area: main;
  min-width: 0;
  min-height: 0;
  animation: slide-up 0.28s ease both;
}

.lobby-layout__main--center {
  display: flex;
  place-content: center;
}

.lobby-layout__chat-toggle {
  position: relative;
}

.lobby-layout__chat-alert {
  position: absolute;
  top: 0;
  right: var(--spacing-1);
  display: grid;
  place-items: center;
  width: 1.5em;
  height: 1.5em;
  border-radius: 50%;
  background: var(--lui-accent);
  font-family: var(--lui-font);
  font-weight: 700;
  font-size: var(--lui-text-small);
  line-height: 1;
  color: var(--lui-ink);
  pointer-events: none;
}

.lobby-layout__panel {
  padding: 0 var(--spacing-3);
}

.lobby-layout__panel:not(:empty) {
  padding-top: var(--spacing-3);
}

.lobby-layout__sidebar {
  grid-area: sidebar;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  border: var(--lui-case-width) solid var(--lui-case);
  border-radius: var(--lui-radius-case);
  background: var(--lui-tile);
  animation: slide-from-right 0.32s ease both;
}

/* The players and chat take what the options leave, and never less than a few messages. */
.lobby-layout__sidebar > :last-child {
  flex: 1 1 0;
  min-height: 24rem;
}

.ll-rules-enter-active,
.ll-rules-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.ll-rules-enter-from,
.ll-rules-leave-to {
  opacity: 0;
  transform: translateY(-0.25rem);
}

@media (width <= 720px) {
  .lobby-layout {
    grid-template: 'header' auto 'main' 1fr / minmax(0, 1fr);
    height: 100dvh;
    padding: 0 var(--spacing-2);
    padding-top: var(--nav-height);
    gap: var(--spacing-2);
    overflow: hidden;
  }

  .lobby-layout--lobby {
    height: auto;
    min-height: 100dvh;
    overflow: auto;
  }

  .lobby-layout__header {
    flex-wrap: wrap;
  }

  .lobby-layout__sidebar {
    grid-area: main;
  }

  .lobby-layout--chat-open:not(.lobby-layout--chat-under) .lobby-layout__main {
    display: none;
  }

  .lobby-layout--chat-under.lobby-layout--chat-open {
    grid-template: 'header' auto 'main' minmax(0, 3fr) 'sidebar' minmax(20rem, 2fr) / minmax(0, 1fr);
  }

  /* The chat is already on screen, so there is nothing to toggle. */
  .lobby-layout--chat-under.lobby-layout--chat-open .lobby-layout__chat-toggle {
    display: none;
  }

  .lobby-layout--chat-under .lobby-layout__sidebar {
    grid-area: sidebar;
  }

  .lobby-layout--chat-under .lobby-layout__sidebar > :last-child {
    min-height: 0;
  }
}
</style>
