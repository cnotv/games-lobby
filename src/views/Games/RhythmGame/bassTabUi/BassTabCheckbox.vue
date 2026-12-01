<script setup lang="ts">
import { LobbyUIPrivateToggle } from '@/components/LobbyUI'

defineProps<{ modelValue?: boolean }>()

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <LobbyUIPrivateToggle
    :model-value="modelValue === true"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
