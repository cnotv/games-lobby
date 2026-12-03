<script setup lang="ts">
import { LobbyUIIconButton } from '@/components/LobbyUI'

defineProps<{ active?: boolean; size?: string }>()
</script>

<template>
  <LobbyUIIconButton :variant="active ? 'primary' : 'ghost'" :size="size === 'sm' ? 'sm' : 'md'">
    <slot />
  </LobbyUIIconButton>
</template>

<style scoped>
/* LobbyUIButton shades its icons; the icon button leaves it to each user, so this one does. */
:slotted(svg) {
  filter: var(--lui-icon-shadow);
}
</style>
