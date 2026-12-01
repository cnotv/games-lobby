<script setup lang="ts">
import { LobbyUIButton } from '@/components/LobbyUI'

// The Bass tab asks for its own button's `default` and `outline` looks and a `sm` size.
defineProps<{ variant?: string; size?: string; disabled?: boolean }>()
</script>

<template>
  <LobbyUIButton
    :variant="variant === 'default' ? 'primary' : 'ghost'"
    :size="size === 'sm' ? 'sm' : 'md'"
    :disabled="disabled"
  >
    <slot />
  </LobbyUIButton>
</template>
