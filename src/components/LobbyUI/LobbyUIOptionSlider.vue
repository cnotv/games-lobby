<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import LobbyUISlider from './LobbyUISlider.vue'
import type { LobbyConfigSelectOption } from '@/types/lobbyWizard'

const MAX_STEPPED_OPTIONS = 4

const props = withDefaults(
  defineProps<{
    modelValue: string | number
    options: LobbyConfigSelectOption[]
    label: string
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' }
)

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
}>()

const selectedIndex = computed(() =>
  Math.max(
    0,
    props.options.findIndex((option) => option.value === props.modelValue)
  )
)
const selectedLabel = computed(() => props.options[selectedIndex.value]?.label ?? '')
const isStepped = computed(() => props.options.length <= MAX_STEPPED_OPTIONS)

const slideDirection = ref<'forward' | 'backward'>('forward')
watch(selectedIndex, (next, previous) => {
  slideDirection.value = next > previous ? 'forward' : 'backward'
})

const pick = (index: number): void => {
  const option = props.options[index]
  if (option) emit('update:modelValue', option.value)
}
</script>

<template>
  <div
    class="lui-option-slider"
    :class="[`lui-option-slider--${size}`, { 'lui-option-slider--stepped': isStepped }]"
  >
    <button
      v-if="!isStepped"
      type="button"
      class="lui-option-slider__arrow"
      tabindex="-1"
      :aria-label="`Previous ${label}`"
      :disabled="selectedIndex === 0"
      @click="pick(selectedIndex - 1)"
    >
      <ChevronLeft />
    </button>

    <div class="lui-option-slider__face">
      <span class="lui-option-slider__window">
        <Transition :name="`lui-option-slider-${slideDirection}`">
          <span :key="selectedIndex" class="lui-option-slider__value">{{ selectedLabel }}</span>
        </Transition>
      </span>
      <LobbyUISlider
        class="lui-option-slider__range"
        :model-value="selectedIndex"
        :min="0"
        :max="options.length - 1"
        :step="1"
        :label="label"
        :aria-valuetext="selectedLabel"
        @update:model-value="pick"
      />
      <span v-if="isStepped" class="lui-option-slider__steps" aria-hidden="true">
        <span
          v-for="(option, index) in options"
          :key="option.value"
          class="lui-option-slider__step"
          :class="{ 'lui-option-slider__step--reached': index <= selectedIndex }"
        />
      </span>
    </div>

    <button
      v-if="!isStepped"
      type="button"
      class="lui-option-slider__arrow"
      tabindex="-1"
      :aria-label="`Next ${label}`"
      :disabled="selectedIndex === options.length - 1"
      @click="pick(selectedIndex + 1)"
    >
      <ChevronRight />
    </button>
  </div>
</template>

<style scoped>
.lui-option-slider {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
  min-width: 0;
  max-width: 100%;
  color: var(--lui-text-color);
  font-family: var(--lui-font);
  font-weight: 900;
  font-size: var(--lui-text-medium);
}

.lui-option-slider--sm {
  font-size: var(--lui-text-small);
}

.lui-option-slider__face {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  width: min(18rem, 70vw);
  max-width: 100%;
  min-width: 0;
  padding: var(--spacing-1) var(--spacing-2);
  border: 3px solid transparent;
  border-radius: var(--lui-radius-sketch);
}

.lui-option-slider__face:focus-within {
  color: var(--lui-focus-color);
  border-color: var(--lui-focus-color);
}

/* One grid cell holds both the leaving and the entering label while they slide. */
.lui-option-slider__window {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
}

.lui-option-slider__value {
  grid-area: 1 / 1;
  padding: 0.1em 0.25em;
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: var(--lui-text-shadow);
}

/* With many values only the text shows; the range stays focusable underneath it. */
.lui-option-slider:not(.lui-option-slider--stepped) .lui-option-slider__range {
  position: absolute;
  inset: 0;
  height: 100%;
  opacity: 0;
  pointer-events: none;
}

/* Inset by half the thumb, so each dot sits where the thumb stops. */
.lui-option-slider__steps {
  display: flex;
  justify-content: space-between;
  padding-inline: 0.5rem;
}

.lui-option-slider__step {
  width: 0.5rem;
  height: 0.5rem;
  border: 2px solid var(--lui-stroke);
  border-radius: 50%;
  box-shadow: var(--lui-border-shadow);
}

.lui-option-slider__step--reached {
  background: var(--lui-stroke);
}

.lui-option-slider__arrow {
  display: flex;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  filter: drop-shadow(2px 2px 0 #000);
  cursor: pointer;
}

.lui-option-slider__arrow:disabled {
  opacity: 0.3;
  cursor: default;
}

.lui-option-slider-forward-enter-active,
.lui-option-slider-forward-leave-active,
.lui-option-slider-backward-enter-active,
.lui-option-slider-backward-leave-active {
  transition:
    transform 0.15s ease-out,
    opacity 0.15s ease-out;
}

.lui-option-slider-forward-enter-from,
.lui-option-slider-backward-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

.lui-option-slider-forward-leave-to,
.lui-option-slider-backward-enter-from {
  transform: translateX(-100%);
  opacity: 0;
}
</style>
