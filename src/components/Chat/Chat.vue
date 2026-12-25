<script setup lang="ts">
import { ref, watch, nextTick, computed } from 'vue'
import { Send, Plus, Minus } from 'lucide-vue-next'
import type { ChatMessage } from '@webgamekit/chat'
import { LobbyUIIconButton, LobbyUINameInput } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import ChatMessageItem from './ChatMessage.vue'

const isUserMessage = (message: ChatMessage): boolean =>
  message.kind === undefined || message.kind === 'user'

const isSameUser = (a: ChatMessage, b: ChatMessage): boolean =>
  isUserMessage(a) && isUserMessage(b) && a.senderId === b.senderId

const FONT_SCALE_MIN = 0.75
const FONT_SCALE_MAX = 2
const FONT_SCALE_STEP = 0.15

const props = defineProps<{
  messages: ChatMessage[]
  localPeerId: string
  placeholder?: string
  disabled?: boolean
  /** A chat given a few rows: no zoom buttons, one line per message. */
  compact?: boolean
}>()

const emit = defineEmits<{
  send: [text: string]
}>()

const draft = ref('')
const listReference = ref<HTMLDivElement | null>(null)
const fontScale = ref(1)

const fontScaleStyle = computed(() => ({ '--chat-font-scale': String(fontScale.value) }))

const zoomIn = (): void => {
  fontScale.value = Math.min(FONT_SCALE_MAX, +(fontScale.value + FONT_SCALE_STEP).toFixed(2))
}

const zoomOut = (): void => {
  fontScale.value = Math.max(FONT_SCALE_MIN, +(fontScale.value - FONT_SCALE_STEP).toFixed(2))
}

const submit = (): void => {
  const value = draft.value.trim()
  if (!value) return
  emit('send', value)
  draft.value = ''
}

const scrollToBottom = async (): Promise<void> => {
  await nextTick()
  const element = listReference.value
  if (element) element.scrollTop = element.scrollHeight
}

watch(() => props.messages.length, scrollToBottom)
</script>

<template>
  <div class="chat" :class="{ 'chat--compact': compact }" :style="fontScaleStyle">
    <div v-if="!compact" class="chat__zoom">
      <LobbyUIIconButton
        size="sm"
        title="Decrease chat font"
        aria-label="Decrease chat font"
        :disabled="fontScale <= FONT_SCALE_MIN"
        @click="zoomOut"
      >
        <Minus class="chat__icon" aria-hidden="true" />
      </LobbyUIIconButton>
      <LobbyUIIconButton
        size="sm"
        title="Increase chat font"
        aria-label="Increase chat font"
        :disabled="fontScale >= FONT_SCALE_MAX"
        @click="zoomIn"
      >
        <Plus class="chat__icon" aria-hidden="true" />
      </LobbyUIIconButton>
    </div>
    <div ref="listReference" class="chat__list">
      <ChatMessageItem
        v-for="(message, index) in messages"
        :key="message.id"
        :message="message"
        :is-own="message.senderId === localPeerId"
        :grouped-with-previous="index > 0 && isSameUser(messages[index - 1], message)"
        :grouped-with-next="index < messages.length - 1 && isSameUser(messages[index + 1], message)"
        :compact="compact"
      />
    </div>
    <form class="chat__form" @submit.prevent="submit">
      <LobbyUINameInput
        v-model="draft"
        class="chat__input"
        :placeholder="placeholder ?? 'Type a message...'"
        :disabled="disabled"
      />
      <LobbyUIIconButton
        type="submit"
        title="Send message"
        aria-label="Send message"
        :disabled="disabled || !draft.trim()"
      >
        <Send class="chat__icon" aria-hidden="true" />
      </LobbyUIIconButton>
    </form>
  </div>
</template>

<style scoped>
.chat {
  --chat-font-scale: 1;

  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--spacing-2);
  height: 100%;
  min-height: 0;
  font-size: calc(var(--font-size-md, 1rem) * var(--chat-font-scale));
}

.chat--compact {
  gap: var(--spacing-1);
}

.chat--compact .chat__form {
  padding-inline: 0;
}

.chat__zoom {
  display: flex;
  gap: var(--spacing-1);
  justify-content: flex-end;
}

.chat__icon {
  width: var(--lui-text-small);
  height: var(--lui-text-small);
  stroke-width: 3;
  filter: var(--lui-icon-shadow);
}

.chat__list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
}

.chat__form {
  display: flex;
  padding: 0 var(--spacing-2) var(--spacing-1);
  align-items: center;
  gap: var(--spacing-2);
}

.chat__input {
  flex: 1;
  min-width: 0;
}
</style>
