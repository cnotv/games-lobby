<script setup lang="ts">
import type { LobbyConfigField, LobbyConfigValue } from '@/types/lobbyWizard'
import LobbyUIRow from './LobbyUIRow.vue'
import LobbyUIConfigField from './LobbyUIConfigField.vue'

defineProps<{
  configFields: LobbyConfigField[]
}>()

const emit = defineEmits<{
  configChange: [key: string, value: LobbyConfigValue]
}>()
</script>

<template>
  <slot name="profile-extra" />

  <LobbyUIRow
    v-for="field in configFields"
    :key="field.key"
    :label="field.label"
    :icon="field.icon"
    :busy="field.type === 'select' && field.isLoading"
  >
    <LobbyUIConfigField :field="field" @change="(key, value) => emit('configChange', key, value)" />
  </LobbyUIRow>
</template>
