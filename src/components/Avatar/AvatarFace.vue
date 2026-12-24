<script setup lang="ts">
import { computed } from 'vue'
import { AVATAR_INK } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import { normalizeAvatar } from './avatarConfig'
import { EYES_MARKUP, HAIR_MARKUP, MOUTH_MARKUP } from './avatarParts'

const props = withDefaults(defineProps<{ avatar?: Partial<AvatarConfig>; size?: string }>(), {
  avatar: undefined,
  size: '3rem'
})

const layers = computed(() => normalizeAvatar(props.avatar))
// The markup is built from fixed strings in avatarParts, never from player input.
const markup = computed(
  () =>
    `${EYES_MARKUP[layers.value.eyes]}${MOUTH_MARKUP[layers.value.mouth]}${HAIR_MARKUP[layers.value.hair]}`
)
</script>

<template>
  <svg
    class="avatar-face"
    viewBox="0 0 100 100"
    role="img"
    aria-label="Avatar"
    :style="{ width: size, height: size }"
  >
    <circle cx="50" cy="52" r="42" :fill="layers.color" :stroke="AVATAR_INK" stroke-width="3" />
    <g v-html="markup" />
  </svg>
</template>

<style scoped>
.avatar-face {
  display: block;
  flex-shrink: 0;
}
</style>
