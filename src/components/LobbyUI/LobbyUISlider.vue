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
  --lui-slider-stroke: 0.75rem;

  display: block;
  width: 100%;
  min-width: 0;
  height: 1.75rem;
  background: transparent;
  cursor: pointer;
  appearance: none;
}

.lui-slider::-webkit-slider-runnable-track {
  height: var(--lui-slider-stroke);
  border-radius: var(--lui-slider-stroke);
  background: var(--lui-screen);
}

.lui-slider::-moz-range-track {
  height: var(--lui-slider-stroke);
  border-radius: var(--lui-slider-stroke);
  background: var(--lui-screen);
}

/* A white key knob with the orange cap in its middle. */
.lui-slider::-webkit-slider-thumb {
  width: 1.75rem;
  height: 1.75rem;
  box-sizing: border-box;
  margin-top: calc(var(--lui-slider-stroke) / 2 - 0.875rem);
  border: var(--lui-seam-width) solid var(--lui-seam);
  border-radius: 50%;
  background: radial-gradient(circle, var(--lui-accent) 45%, var(--lui-key-face) 50%);
  box-shadow: var(--lui-dimple-shadow);
  appearance: none;
}

.lui-slider::-moz-range-thumb {
  width: 1.75rem;
  height: 1.75rem;
  box-sizing: border-box;
  border: var(--lui-seam-width) solid var(--lui-seam);
  border-radius: 50%;
  background: radial-gradient(circle, var(--lui-accent) 45%, var(--lui-key-face) 50%);
  box-shadow: var(--lui-dimple-shadow);
}

.lui-slider:focus-visible {
  outline: none;
}

.lui-slider:focus-visible::-webkit-slider-thumb {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
}

.lui-slider:focus-visible::-moz-range-thumb {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
}
</style>
