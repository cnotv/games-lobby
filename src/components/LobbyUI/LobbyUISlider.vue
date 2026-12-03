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

/* The bar is a single rounded white stroke, with nothing to fill. */
.lui-slider::-webkit-slider-runnable-track {
  height: var(--lui-slider-stroke);
  border-radius: var(--lui-slider-stroke);
  box-shadow: var(--lui-border-shadow);
  background: var(--lui-stroke);
}

.lui-slider::-moz-range-track {
  height: var(--lui-slider-stroke);
  border-radius: var(--lui-slider-stroke);
  box-shadow: var(--lui-border-shadow);
  background: var(--lui-stroke);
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
