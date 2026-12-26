<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { MoveVertical, Smartphone } from 'lucide-vue-next'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import { useDialogFocusTrap } from '@/composables/useDialogFocusTrap'
import GameSoundToggles from '@/components/GameSoundToggles.vue'
import LobbyUIButton from '@/components/LobbyUI/LobbyUIButton.vue'
import LobbyUIFocusHint from '@/components/LobbyUI/LobbyUIFocusHint.vue'
import { MAX_TILT_DEGREES } from './config'
import { getPreviewBallOffset } from './tilt'
import type { CalibrationStep, ScreenTilt } from './types'

const props = defineProps<{
  canCalibrate: boolean
  isCalibrated: boolean
  step: CalibrationStep
  liveTilt: ScreenTilt
  stageColor: string
  inkColor: string
}>()

const emit = defineEmits<{
  close: []
  calibrate: []
  capture: []
  cancelCalibration: []
  reset: []
  restart: []
}>()

const calibrateReference = ref<InstanceType<typeof LobbyUIButton> | null>(null)
const dialogReference = ref<HTMLElement | null>(null)
const { focusedHint, inputSource } = useDialogFocusTrap(dialogReference)

const STEP_PROMPTS: Record<'level' | 'tilt', string> = {
  level: 'Hold the device the way you like to play, then set level.',
  tilt: 'Roll the ball to the top or the bottom edge as far as you will go, then set.'
}

const STEP_NUMBERS: Record<'level' | 'tilt', number> = {
  level: 1,
  tilt: 2
}

const STEP_ICONS = { level: Smartphone, tilt: MoveVertical }

const isMeasuring = computed(() => props.step === 'level' || props.step === 'tilt')
const stepNumber = computed(() =>
  isMeasuring.value ? STEP_NUMBERS[props.step as 'level' | 'tilt'] : 0
)
const stepIcon = computed(() =>
  isMeasuring.value ? STEP_ICONS[props.step as 'level' | 'tilt'] : null
)

const ballStyle = computed(() => {
  const { x, y } = getPreviewBallOffset(props.liveTilt, MAX_TILT_DEGREES)
  return { left: `${50 + x * 42}%`, top: `${50 + y * 42}%` }
})

const isCalibrating = computed(() => isMeasuring.value)
const isReviewing = computed(() => props.step === 'review')

const summary = computed(() => {
  if (props.step === 'review') return 'Calibrated. Start this round again, or keep playing?'
  if (props.step === 'level' || props.step === 'tilt') return STEP_PROMPTS[props.step]
  if (!props.isCalibrated && props.canCalibrate) {
    return 'Calibrate before you play, so the tilt feels right for how you hold the phone.'
  }
  return props.canCalibrate
    ? 'Calibrate to set level, then how far you tip. It counts the same every way.'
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
  <div
    class="tm-options__backdrop"
    :style="{ backgroundColor: stageColor, color: inkColor }"
    @click.self="emit('close')"
  >
    <div
      ref="dialogReference"
      class="tm-options lui-slide-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tm-options-title"
    >
      <h2 id="tm-options-title" class="tm-options__title">Options</h2>
      <p v-if="stepIcon" class="tm-options__step">
        <component :is="stepIcon" class="tm-options__step-icon" aria-hidden="true" />
        Step {{ stepNumber }} of 2
      </p>
      <p class="tm-options__summary">{{ summary }}</p>

      <div
        v-if="canCalibrate"
        class="tm-options__preview"
        role="img"
        aria-label="Test the ball with your tilt"
      >
        <span class="tm-options__ball" :style="ballStyle"></span>
      </div>

      <div v-if="isReviewing" class="tm-options__actions tm-options__actions--column" data-lui-row>
        <LobbyUIButton variant="cta" size="sm" @click="emit('restart')">Restart</LobbyUIButton>
        <LobbyUIButton variant="ghost" size="sm" @click="emit('close')">Keep playing</LobbyUIButton>
      </div>

      <div
        v-else-if="isCalibrating"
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

      <div v-if="!isReviewing" class="tm-options__actions" data-lui-row>
        <GameSoundToggles />
      </div>

      <LobbyUIButton v-if="!isReviewing" variant="ghost" size="sm" @click="emit('close')">
        {{ isCalibrated ? 'Done' : 'Skip' }}
      </LobbyUIButton>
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
  animation: tm-options-cover 0.5s ease-out both;
}

/* The iris the start screen and level change cover the board with, so options open the same way. */
@keyframes tm-options-cover {
  from {
    clip-path: circle(0% at 50% 50%);
  }

  to {
    clip-path: circle(120% at 50% 50%);
  }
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
  color: inherit;
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
}

.tm-options__step {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}

.tm-options__step-icon {
  width: 1.6em;
  height: 1.6em;
  filter: var(--lui-icon-shadow);
}

/* An empty box with only edges, so the ball is the one thing to read the calibration from. */
.tm-options__preview {
  position: relative;
  width: 9rem;
  height: 9rem;
  border: 3px solid var(--lui-text-color);
  border-radius: var(--lui-radius-sketch);
  box-shadow: var(--lui-border-shadow);
}

.tm-options__ball {
  position: absolute;
  width: 1.4rem;
  height: 1.4rem;
  border-radius: 50%;
  background: var(--lui-focus-color);
  box-shadow: var(--lui-border-shadow);
  transform: translate(-50%, -50%);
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
