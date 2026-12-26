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
const longestLabelLength = computed(() =>
  Math.max(1, ...props.options.map((option) => option.label.length))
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

// Where the middle of the thumb stops for an option, which its dot and label are centred on.
const stepPosition = (index: number): string =>
  `calc(0.75rem + (100% - 1.5rem) * ${index / Math.max(1, props.options.length - 1)})`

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
    :style="{
      '--lui-option-chars': longestLabelLength,
      '--lui-option-count': options.length
    }"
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
      <span v-if="!isStepped" class="lui-option-slider__window">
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
        <template v-if="isStepped">
          <span
            v-for="(option, index) in options"
            :key="option.value"
            class="lui-option-slider__step"
            :class="{ 'lui-option-slider__step--picked': index === selectedIndex }"
            :style="{ left: stepPosition(index) }"
            aria-hidden="true"
          />
        </template>
      </div>
      <span v-if="isStepped" class="lui-option-slider__labels" aria-hidden="true">
        <span
          v-for="(option, index) in options"
          :key="option.value"
          class="lui-option-slider__label"
          :class="{ 'lui-option-slider__label--picked': index === selectedIndex }"
          :style="{ left: stepPosition(index) }"
        >
          {{ option.label }}
        </span>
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
  gap: var(--spacing-1);
  width: fit-content;
  min-width: 0;
  max-width: 100%;
  color: var(--lui-text-color);
  font-family: var(--lui-font);
  font-weight: 900;
  font-size: var(--lui-text-small);
}

.lui-option-slider--sm {
  font-size: var(--lui-text-tiny);
}

.lui-option-slider__face {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 0 1 auto;
  min-width: 0;

  /* Each step is the longest label, at least 3rem, plus one fixed gap, so the spacing never scales with the text. */
  width: calc(
    var(--lui-option-count) * (max(var(--lui-option-chars) * 1ch, 3rem) + var(--spacing-4))
  );
  max-width: 100%;
  font-size: var(--lui-text-micro);
}

.lui-option-slider:not(.lui-option-slider--stepped) .lui-option-slider__face {
  width: calc(max(var(--lui-option-chars) * 1ch, 3rem) + var(--spacing-4));
  font-size: inherit;
}

.lui-option-slider__face:focus-within .lui-option-slider__value,
.lui-option-slider__face:focus-within .lui-option-slider__label:first-child {
  transform: translateX(-0.75rem);
}

.lui-option-slider__label:last-child {
  transform: translateX(calc(-100% + 0.75rem));
}

.lui-option-slider__label--picked {
  color: var(--lui-focus-color);
}

.lui-option-slider__labels {
  position: relative;
  height: 1.6em;
}

.lui-option-slider__label {
  position: absolute;
  top: 0.2em;
  white-space: nowrap;
  text-shadow: var(--lui-text-shadow);
  transform: translateX(-50%);
  opacity: 0.7;
}

.lui-option-slider__label--picked {
  opacity: 1;
}

.lui-option-slider--stepped .lui-option-slider__rail {
  position: relative;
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

/* Dots sit on the bar; the thumb stands in for the picked one. */
.lui-option-slider__step {
  position: absolute;
  top: 50%;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  box-shadow: var(--lui-border-shadow);
  background: var(--lui-stroke);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.lui-option-slider__step--picked {
  visibility: hidden;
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
  filter: var(--lui-icon-shadow);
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
