<script setup lang="ts">
import { computed } from 'vue'
import { LobbyUIConfigField } from '@/components/LobbyUI'
import type { LobbyConfigField } from '@/types/lobbyWizard'

const props = defineProps<{
  modelValue?: string
  options: { value: string; label: string }[]
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const field = computed(
  (): LobbyConfigField => ({
    type: 'select',
    key: 'input',
    label: 'Input',
    value: props.modelValue ?? '',
    options: props.options,
    // Input names are too long to sit side by side over a bar.
    asText: true
  })
)
</script>

<template>
  <LobbyUIConfigField
    :field="field"
    size="sm"
    @change="(_key, value) => emit('update:modelValue', String(value))"
  />
</template>
