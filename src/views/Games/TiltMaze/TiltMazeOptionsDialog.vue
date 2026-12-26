<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import { useDialogFocusTrap } from '@/composables/useDialogFocusTrap'
import GameSoundToggles from '@/components/GameSoundToggles.vue'
import LobbyUIButton from '@/components/LobbyUI/LobbyUIButton.vue'
import LobbyUIFocusHint from '@/components/LobbyUI/LobbyUIFocusHint.vue'
import type { CalibrationStep } from './types'

const props = defineProps<{
  canCalibrate: boolean
  isCalibrated: boolean
  step: CalibrationStep
}>()

const emit = defineEmits<{
  close: []
  calibrate: []
  capture: []
  cancelCalibration: []
  reset: []
}>()

const calibrateReference = ref<InstanceType<typeof LobbyUIButton> | null>(null)
const dialogReference = ref<HTMLElement | null>(null)
const { focusedHint, inputSource } = useDialogFocusTrap(dialogReference)

const STEP_PROMPTS: Record<Exclude<CalibrationStep, 'idle'>, string> = {
  level: 'Hold the device the way you like to play, then set level.',
  forward: 'Tip it forward as far as you will go, then set.',
  back: 'Now tip it back as far as you will go, then set.'
}

const isCalibrating = computed(() => props.step !== 'idle')

const summary = computed(() => {
  if (props.step !== 'idle') return STEP_PROMPTS[props.step]
  return props.canCalibrate
    ? 'Calibrate to set level, then how far forward and back you tip.'
    : 'Calibration needs a tilt sensor, and none is reporting.'
})

onMounted(() => {
  const element = calibrateReference.value?.$el as HTMLElement | undefined
  element?.focus?.()
})

useMenuNavigation(
  (action) => {
    if (action === 'cancel') emit('close')
  },
  undefined,
  { modal: true }
)
</script>

<template>
  <div class="tm-options__backdrop" @click.self="emit('close')">
    <div
      ref="dialogReference"
      class="tm-options lui-slide-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tm-options-title"
    >
      <h2 id="tm-options-title" class="tm-options__title">Options</h2>
      <p class="tm-options__summary">{{ summary }}</p>

      <div
        v-if="isCalibrating"
        class="tm-options__actions tm-options__actions--column"
        data-lui-row
      >
        <LobbyUIButton variant="cta" size="sm" @click="emit('capture')">Set</LobbyUIButton>
        <LobbyUIButton variant="ghost" size="sm" @click="emit('cancelCalibration')">
          Cancel
        </LobbyUIButton>
      </div>

      <div v-else class="tm-options__actions tm-options__actions--column" data-lui-row>
        <LobbyUIButton
          ref="calibrateReference"
          variant="cta"
          size="sm"
          :disabled="!canCalibrate"
          @click="emit('calibrate')"
        >
          Calibrate
        </LobbyUIButton>
        <LobbyUIButton variant="ghost" size="sm" :disabled="!isCalibrated" @click="emit('reset')">
          Reset
        </LobbyUIButton>
      </div>

      <div class="tm-options__actions" data-lui-row>
        <GameSoundToggles />
      </div>

      <LobbyUIButton variant="ghost" size="sm" @click="emit('close')">Done</LobbyUIButton>
    </div>
    <LobbyUIFocusHint :hint="focusedHint" :visible="inputSource === 'gamepad'" />
  </div>
</template>

<style scoped>
.tm-options__backdrop {
  position: absolute;
  inset: 0;
  z-index: var(--z-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-4);
  background: var(--lui-backdrop-tint);
  backdrop-filter: blur(var(--lui-backdrop-blur));
}

.tm-options {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-3);
  max-width: 24rem;
  text-align: center;
}

.tm-options__title {
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-medium);
  color: var(--lui-focus-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
}

.tm-options__summary {
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
}

.tm-options__actions--column {
  flex-direction: column;
}

.tm-options__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-2);
}
</style>
