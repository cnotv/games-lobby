<script setup lang="ts">
import type { ChatMessage } from '@webgamekit/chat'

defineProps<{
  message: ChatMessage
  isOwn: boolean
  groupedWithPrevious?: boolean
  groupedWithNext?: boolean
}>()
</script>

<template>
  <div
    class="chat-message"
    :class="{
      'chat-message--own': isOwn,
      'chat-message--system': message.kind === 'system',
      'chat-message--success': message.kind === 'success',
      'chat-message--grouped': groupedWithPrevious,
      'chat-message--group-top': !groupedWithPrevious && groupedWithNext,
      'chat-message--group-middle': groupedWithPrevious && groupedWithNext,
      'chat-message--group-bottom': groupedWithPrevious && !groupedWithNext
    }"
  >
    <span v-if="!groupedWithPrevious" class="chat-message__sender">{{ message.senderName }}</span>
    <span class="chat-message__text">{{ message.text }}</span>
  </div>
</template>

<style scoped>
.chat-message {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-0);
  padding: var(--spacing-1) var(--spacing-2);
  border-radius: var(--radius-xl);
  background: var(--lui-bubble);
  color: var(--lui-ink);
  font-family: var(--lui-font);
  font-size: inherit;
  overflow-wrap: break-word;
}

.chat-message--own {
  background: var(--lui-bubble-own);
  align-self: flex-end;
}

.chat-message--grouped {
  margin-top: calc(var(--spacing-1) * -1 + 2px);
}

.chat-message--group-top {
  border-bottom-left-radius: var(--radius-sm);
  border-bottom-right-radius: var(--radius-sm);
}

.chat-message--group-middle {
  border-radius: var(--radius-sm);
}

.chat-message--group-bottom {
  border-top-left-radius: var(--radius-sm);
  border-top-right-radius: var(--radius-sm);
}

.chat-message--system {
  background: transparent;
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  opacity: 0.7;
  font-style: italic;
}

.chat-message--success {
  background: var(--chat-success-bg, var(--lui-bubble-own));
  color: var(--chat-success-color, var(--lui-ink));
  font-weight: 700;
  border: 2px solid var(--chat-success-border, transparent);
}

.chat-message__sender {
  font-weight: 600;
  opacity: 0.8;
}

.chat-message__text {
  line-height: 1.3;
}
</style>
