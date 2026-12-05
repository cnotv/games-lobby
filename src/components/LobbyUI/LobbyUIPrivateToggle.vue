<script setup lang="ts">
defineProps<{ modelValue: boolean; label?: string }>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const handleChange = (event: Event): void => {
  emit('update:modelValue', (event.target as HTMLInputElement).checked)
}
</script>

<template>
  <label class="lui-private">
    <input
      type="checkbox"
      class="lui-private__native"
      :aria-label="label"
      :checked="modelValue"
      @change="handleChange"
    />
    <span class="lui-private__box" :class="{ 'lui-private__box--checked': modelValue }" />
  </label>
</template>

<style scoped>
.lui-private {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-1);
  cursor: pointer;
  user-select: none;
}

.lui-private__native {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  pointer-events: none;
}

.lui-private__box {
  position: relative;
  width: 1.75rem;
  height: 1.75rem;
  box-sizing: border-box;
  border: var(--lui-seam-width) solid var(--lui-seam);
  border-radius: var(--lui-radius);
  background: var(--lui-key-face);
  flex-shrink: 0;
}

.lui-private__box::before {
  content: '';
  position: absolute;
  inset: 3px;
  border: 1px solid var(--lui-dimple-rim);
  border-radius: 50%;
  background: var(--lui-dimple);
  box-shadow: var(--lui-dimple-shadow);
}

.lui-private__box--checked::before {
  border-color: var(--lui-seam);
  background: var(--lui-seam);
  box-shadow: none;
}

.lui-private__box--checked::after {
  content: '';
  position: absolute;
  top: 45%;
  left: 50%;
  width: 0.3rem;
  height: 0.6rem;
  border: solid #fff;
  border-width: 0 2px 2px 0;
  transform: translate(-50%, -50%) rotate(45deg);
}

.lui-private__native:focus + .lui-private__box,
.lui-private__native:focus-visible + .lui-private__box {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
  outline-offset: 2px;
}
</style>
