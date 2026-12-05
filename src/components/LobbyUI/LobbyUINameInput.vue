<script setup lang="ts">
defineProps<{
  modelValue: string
  placeholder?: string
  maxlength?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  blur: []
  change: []
}>()

const onInput = (event: Event): void => {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <input
    :value="modelValue"
    type="text"
    class="lui-name-input"
    :placeholder="placeholder"
    :maxlength="maxlength"
    @input="onInput"
    @blur="emit('blur')"
    @change="emit('change')"
  />
</template>

<style scoped>
.lui-name-input {
  width: 100%;
  padding: var(--spacing-2) var(--spacing-3);
  border: 0;
  border-radius: var(--lui-radius-large);
  background: var(--lui-screen);
  color: var(--lui-screen-text);
  font-family: var(--lui-font);
  font-weight: var(--lui-weight);
  font-size: var(--lui-text-medium);
  box-sizing: border-box;
  caret-color: var(--lui-amber);
}

.lui-name-input::placeholder {
  color: var(--lui-screen-text);
  opacity: 0.6;
}

.lui-name-input:focus,
.lui-name-input:focus-visible {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
  outline-offset: 2px;
}
</style>
