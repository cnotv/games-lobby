<script setup lang="ts">
import { Shuffle } from 'lucide-vue-next'
import {
  LobbyUIButton,
  LobbyUIColorSwatches,
  LobbyUIOptionToggle,
  LobbyUIRow
} from '@/components/LobbyUI'
import { AVATAR_COLORS, AVATAR_EYES, AVATAR_HAIRS, AVATAR_MOUTHS } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import AvatarFace from './AvatarFace.vue'
import { normalizeAvatar, randomAvatar } from './avatarConfig'

const props = defineProps<{ modelValue: AvatarConfig }>()
const emit = defineEmits<{ 'update:modelValue': [value: AvatarConfig] }>()

const toOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) }))

const layerRows = [
  { key: 'eyes', label: 'Eyes', options: toOptions(AVATAR_EYES) },
  { key: 'mouth', label: 'Mouth', options: toOptions(AVATAR_MOUTHS) },
  { key: 'hair', label: 'Hair', options: toOptions(AVATAR_HAIRS) }
] as const

const update = (key: keyof AvatarConfig, value: string): void =>
  emit('update:modelValue', normalizeAvatar({ ...props.modelValue, [key]: value }))
</script>

<template>
  <div class="avatar-builder">
    <AvatarFace :avatar="modelValue" size="7rem" />
    <LobbyUIRow v-for="row in layerRows" :key="row.key" :label="row.label">
      <LobbyUIOptionToggle
        :model-value="modelValue[row.key]"
        :options="row.options"
        size="sm"
        @update:model-value="update(row.key, $event)"
      />
    </LobbyUIRow>
    <LobbyUIRow label="Color">
      <LobbyUIColorSwatches
        :model-value="modelValue.color"
        :colors="AVATAR_COLORS"
        @update:model-value="update('color', $event)"
      />
    </LobbyUIRow>
    <LobbyUIButton @click="emit('update:modelValue', randomAvatar())">
      <Shuffle /> Random
    </LobbyUIButton>
  </div>
</template>

<style scoped>
.avatar-builder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-3);
  width: 100%;
}
</style>
