<script setup lang="ts">
import { computed } from 'vue'
import { AVATAR_SKINS, AVATAR_TEAL, AVATAR_YELLOW } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import { normalizeAvatar } from './avatarConfig'
import { EYES_MARKUP, HAIR_MARKUP, MOUTH_MARKUP } from './avatarParts'

const props = defineProps<{
  avatar?: AvatarConfig
  color: string
  /** Read out and shown on hover; leave it out where the name is written beside the face. */
  label?: string
}>()

// Fixed strings from avatarParts, picked by a checked key: nothing a player sends gets in here.
const markup = computed(() => {
  const { eyes, mouth, hair } = normalizeAvatar(props.avatar)
  return `${HAIR_MARKUP[hair]}${EYES_MARKUP[eyes]}${MOUTH_MARKUP[mouth]}`
})
</script>

<template>
  <svg
    class="avatar-face"
    viewBox="0 0 120 126"
    :role="label ? 'img' : undefined"
    :aria-hidden="label ? undefined : true"
  >
    <title v-if="label">{{ label }}</title>
    <path
      :fill="AVATAR_SKINS[color] ?? color"
      d="M64 27 C92 28 105 49 106 77 C107 105 89 124 59 124 C30 124 14 104 14 74 C14 45 33 26 64 27 Z"
    />
    <g :fill="AVATAR_YELLOW">
      <ellipse cx="27" cy="82" rx="9.5" ry="8.5" />
      <ellipse cx="93" cy="84" rx="10.5" ry="8.5" transform="rotate(-12 93 84)" />
    </g>
    <path :fill="AVATAR_TEAL" d="M64 66 Q70 72 66 78 Q59 82 53 77 Q56 71 64 66 Z" />
    <g v-html="markup" />
  </svg>
</template>

<style scoped>
.avatar-face {
  display: block;
  flex-shrink: 0;
  overflow: visible;
}
</style>
