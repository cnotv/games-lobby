<script setup lang="ts">
defineProps<{
  modelValue: number
  min: number
  max: number
  step?: number
  label: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const handleInput = (event: Event): void => {
  emit('update:modelValue', Number((event.target as HTMLInputElement).value))
}
</script>

<template>
  <input
    class="lui-slider"
    type="range"
    :value="modelValue"
    :min="min"
    :max="max"
    :step="step"
    :aria-label="label"
    @input="handleInput"
  />
</template>

<style scoped>
.lui-slider {
  --lui-slider-stroke: 4px;

  display: block;
  width: 100%;
  min-width: 0;
  height: 1.5rem;
  background: transparent;
  cursor: pointer;
  appearance: none;
}

/* The bar runs from the middle of the first stop to the middle of the last, drawn as a white
   stroke over its black shadow inside a track that is still as wide as the input, so the knob
   reaches both edges and the bar never pokes out past it. */
.lui-slider::-webkit-slider-runnable-track {
  height: var(--lui-slider-stroke);
  background:
    linear-gradient(var(--lui-stroke), var(--lui-stroke)) 0.75rem 0 / calc(100% - 1.5rem) 100%
      no-repeat,
    linear-gradient(#000, #000) calc(0.75rem + 3px) 3px / calc(100% - 1.5rem) 100% no-repeat;
}

.lui-slider::-moz-range-track {
  height: var(--lui-slider-stroke);
  background:
    linear-gradient(var(--lui-stroke), var(--lui-stroke)) 0.75rem 0 / calc(100% - 1.5rem) 100%
      no-repeat,
    linear-gradient(#000, #000) calc(0.75rem + 3px) 3px / calc(100% - 1.5rem) 100% no-repeat;
}

.lui-slider::-webkit-slider-thumb {
  width: 1.5rem;
  height: 1.5rem;
  margin-top: calc(var(--lui-slider-stroke) / 2 - 0.75rem);
  border: 2px solid var(--lui-stroke);
  border-radius: var(--lui-radius-sketch-small);
  box-shadow: var(--lui-border-shadow);
  background: var(--lui-stroke);
  appearance: none;
}

.lui-slider::-moz-range-thumb {
  width: 1.5rem;
  height: 1.5rem;
  border: 2px solid var(--lui-stroke);
  border-radius: var(--lui-radius-sketch-small);
  box-shadow: var(--lui-border-shadow);
  background: var(--lui-stroke);
}

.lui-slider:focus-visible {
  outline: none;
}

.lui-slider:focus-visible::-webkit-slider-thumb {
  border-color: var(--lui-focus-color);
}

.lui-slider:focus-visible::-moz-range-thumb {
  border-color: var(--lui-focus-color);
}
</style>
