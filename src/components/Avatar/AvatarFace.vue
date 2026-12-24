<script setup lang="ts">
import { computed } from 'vue'
import { AVATAR_INK } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import { normalizeAvatar } from './avatarConfig'
import { EYES_MARKUP, HAIR_MARKUP, MOUTH_MARKUP } from './avatarParts'

const props = defineProps<{
  avatar?: AvatarConfig
  color: string
  /** Read out and shown on hover; leave it out where the name is written beside the face. */
  label?: string
  /** Draws the body too; a list has room for the head only. */
  full?: boolean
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
    :viewBox="full ? '0 0 120 160' : '0 0 120 126'"
    :role="label ? 'img' : undefined"
    :aria-hidden="label ? undefined : true"
  >
    <title v-if="label">{{ label }}</title>
    <g :fill="color" :stroke="AVATAR_INK" stroke-width="3.5" stroke-linecap="round">
      <template v-if="full">
        <path d="M38 140 Q10 146 14 122 Q22 118 24 126 Q24 134 42 130 Z" />
        <path d="M80 132 Q104 156 108 134 Q101 128 97 134 Q94 136 84 126 Z" />
        <path d="M36 158 C32 134 44 116 60 116 C78 116 90 134 85 158 Z" />
      </template>
      <circle cx="17" cy="80" r="10" />
      <circle cx="103" cy="76" r="12" />
      <path
        d="M61 34 C86 32 103 50 101 77 C100 106 84 122 59 122 C33 122 18 106 19 78 C20 50 36 35 61 34 Z"
      />
    </g>
    <g v-html="markup" />
  </svg>
</template>

<style scoped>
/* A white rim, like a sticker, so a dark player colour still stands out on a dark page. */
.avatar-face {
  display: block;
  flex-shrink: 0;
  overflow: visible;
  filter: drop-shadow(1px 0 0 var(--lui-stroke)) drop-shadow(-1px 0 0 var(--lui-stroke))
    drop-shadow(0 1px 0 var(--lui-stroke)) drop-shadow(0 -1px 0 var(--lui-stroke));
}
</style>
