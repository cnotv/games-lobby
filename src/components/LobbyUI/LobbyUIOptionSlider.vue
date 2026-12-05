<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RANGE_SELECT_EVENT } from '@/composables/useMenuNavigation'
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-vue-next'
import LobbyUIIconButton from './LobbyUIIconButton.vue'
import LobbyUIOptionDialog from './LobbyUIOptionDialog.vue'
import LobbyUISlider from './LobbyUISlider.vue'
import type { LobbyConfigSelectOption } from '@/types/lobbyWizard'

const MAX_STEPPED_OPTIONS = 4
const MAX_OPTIONS_WITHOUT_LIST = 10

const props = withDefaults(
  defineProps<{
    modelValue: string | number
    options: LobbyConfigSelectOption[]
    label: string
    size?: 'sm' | 'md'
    /** Shows only the picked value as sliding text, however few the options. */
    asText?: boolean
    /** Offers every option in a dialog; left out, only past ten of them. */
    showAll?: boolean
  }>(),
  { size: 'md', asText: false, showAll: undefined }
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
// A lone option has no steps to stand between, so it reads as text.
const isStepped = computed(
  () => !props.asText && props.options.length > 1 && props.options.length <= MAX_STEPPED_OPTIONS
)

const offersList = computed(() => props.showAll ?? props.options.length > MAX_OPTIONS_WITHOUT_LIST)
const isListOpen = ref(false)
let openedFrom: HTMLElement | null = null

const openList = (): void => {
  if (!offersList.value) return
  openedFrom = document.activeElement as HTMLElement | null
  isListOpen.value = true
}

const closeList = async (): Promise<void> => {
  isListOpen.value = false
  await nextTick()
  openedFrom?.focus()
}

const pickFromList = (value: string | number): void => {
  emit('update:modelValue', value)
  void closeList()
}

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
    v-on="{ [RANGE_SELECT_EVENT]: openList }"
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
      <span v-if="isStepped" class="lui-option-slider__labels" aria-hidden="true">
        <span
          v-for="(option, index) in options"
          :key="option.value"
          class="lui-option-slider__label"
          :class="{ 'lui-option-slider__label--picked': index === selectedIndex }"
          @click="pick(index)"
        >
          {{ option.label }}
        </span>
      </span>
      <span v-else class="lui-option-slider__window">
        <Transition :name="`lui-option-slider-${slideDirection}`">
          <span :key="selectedIndex" class="lui-option-slider__value">{{ selectedLabel }}</span>
        </Transition>
      </span>
      <div class="lui-option-slider__rail">
        <LobbyUISlider
          class="lui-option-slider__range"
          :model-value="selectedIndex"
          :min="0"
          :max="options.length - 1"
          :step="1"
          :label="label"
          :aria-valuetext="selectedLabel"
          :data-lui-list="offersList || undefined"
          @update:model-value="pick"
        />
      </div>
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

    <LobbyUIIconButton
      v-if="offersList"
      size="sm"
      :aria-label="`Show all ${label}`"
      aria-haspopup="dialog"
      @click="openList"
    >
      <LayoutGrid class="lui-option-slider__list-icon" />
    </LobbyUIIconButton>
    <Teleport v-if="isListOpen" to="body">
      <LobbyUIOptionDialog
        :model-value="modelValue"
        :options="options"
        :label="label"
        @pick="pickFromList"
        @close="closeList"
      />
    </Teleport>
  </div>
</template>

<style scoped>
.lui-option-slider {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  width: min(22rem, 80vw);
  min-width: 0;
  max-width: 100%;
  color: var(--lui-text-color);
  font-family: var(--lui-font);
  font-weight: var(--lui-weight);
  font-size: var(--lui-text-small);
}

.lui-option-slider--sm {
  font-size: var(--lui-text-tiny);
}

/* The dark screen strip the value is read on. */
.lui-option-slider__face {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  padding: 3px;
  border-radius: var(--lui-radius-large);
  background: var(--lui-screen);
  color: var(--lui-screen-text);
  text-transform: uppercase;
}

.lui-option-slider__face:focus-within {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
  outline-offset: 2px;
}

.lui-option-slider__labels {
  position: relative;
  z-index: 1;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(min-content, 1fr);
  font-size: var(--lui-text-tiny);
}

.lui-option-slider__label {
  display: grid;
  place-content: center;
  padding: 0.35em 0.25em;
  border-radius: 5px;
  text-align: center;
  cursor: pointer;
}

.lui-option-slider__label--picked {
  background: var(--lui-chip);
  color: var(--lui-screen);
}

/* One grid cell holds both the leaving and the entering label while they slide. */
.lui-option-slider__window {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
}

.lui-option-slider__value {
  grid-area: 1 / 1;
  padding: 0.35em 0.25em;
  overflow: hidden;
  color: var(--lui-amber);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Only the strip shows; the range stays focusable underneath it. */
.lui-option-slider__rail {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}

.lui-option-slider__range {
  height: 100%;
}

.lui-option-slider__arrow {
  display: flex;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  filter: var(--lui-icon-shadow);
  cursor: pointer;
}

.lui-option-slider__arrow svg {
  width: 1.2em;
  height: 1.2em;
}

.lui-option-slider__list-icon {
  width: 1.2em;
  height: 1.2em;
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
