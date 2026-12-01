<script setup lang="ts">
import { LobbyUISlider } from '@/components/LobbyUI'

// The Bass tab speaks in lists of one number, `[85]`; LobbyUISlider takes the number itself.
defineProps<{ modelValue?: number[]; min?: number; max?: number; step?: number; label?: string }>()

const emit = defineEmits<{ 'update:modelValue': [value: number[]] }>()
</script>

<template>
  <LobbyUISlider
    :model-value="modelValue?.[0] ?? 0"
    :min="min ?? 0"
    :max="max ?? 100"
    :step="step"
    :label="label ?? ''"
    @update:model-value="emit('update:modelValue', [$event])"
  />
</template>
