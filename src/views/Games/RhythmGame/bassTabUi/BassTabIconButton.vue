<script setup lang="ts">
import { LobbyUIIconButton } from '@/components/LobbyUI'

defineProps<{ active?: boolean; size?: string }>()
</script>

<template>
  <LobbyUIIconButton :variant="active ? 'primary' : 'ghost'" :size="size === 'sm' ? 'sm' : 'md'">
    <slot />
  </LobbyUIIconButton>
</template>
