<script setup lang="ts">
import '@/assets/styles/lobby-ui.scss'
import ControlsMapperBindings from './ControlsMapperBindings.vue'
import ControlsMapperStyle from './ControlsMapperStyle.vue'
import ControlsMapperFooter from './ControlsMapperFooter.vue'
import type { MapperActionConfig } from './types'
import type { ControlMapping } from '@webgamekit/controls'
import { useControlsMapperStore } from '@/stores/controlsMapper'
import { isTouchScreen } from './useControlAvailability'

const props = defineProps<{
  gameId: string
  actions: MapperActionConfig[]
  defaultMapping?: ControlMapping
  fauxPad?: boolean
  stringDeviceLabel?: string
}>()

// Created here with the game's defaults, so the parts below find the store already set up.
useControlsMapperStore(props.gameId, props.defaultMapping)

const showFauxPad = props.fauxPad !== false && isTouchScreen()
</script>

<template>
  <div class="controls-config">
    <ControlsMapperBindings
      :game-id="gameId"
      :actions="actions"
      :faux-pad="showFauxPad"
      :string-device-label="stringDeviceLabel"
    >
      <template #bass>
        <slot name="bass" />
      </template>
    </ControlsMapperBindings>
    <ControlsMapperStyle v-if="showFauxPad" :game-id="gameId" />

    <ControlsMapperFooter :game-id="gameId" />
  </div>
</template>

<style scoped>
.controls-config {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-5);
}
</style>
