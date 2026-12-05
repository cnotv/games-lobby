<script setup lang="ts">
import type { Component } from 'vue'

type Option = { value: string; label: string; icon?: Component }

withDefaults(
  defineProps<{
    modelValue: string
    options: Option[]
    size?: 'sm' | 'md'
    hideLabelOnMobile?: boolean
  }>(),
  { size: 'md', hideLabelOnMobile: false }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <div
    class="lui-toggle"
    :class="[`lui-toggle--${size}`, { 'lui-toggle--hide-label-mobile': hideLabelOnMobile }]"
  >
    <button
      v-for="opt in options"
      :key="opt.value"
      class="lui-toggle__btn"
      :class="{ 'lui-toggle__btn--active': modelValue === opt.value }"
      type="button"
      :title="opt.label"
      @click="emit('update:modelValue', opt.value)"
    >
      <component :is="opt.icon" v-if="opt.icon" class="lui-toggle__icon" />
      <span class="lui-toggle__label">{{ opt.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.lui-toggle {
  display: flex;
  flex-wrap: wrap;
  gap: var(--lui-seam-width);
  width: fit-content;
  max-width: 100%;
  padding: var(--lui-seam-width);
  border-radius: 5px;
  background: var(--lui-seam);
}

.lui-toggle__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-1);
  padding: var(--spacing-2) var(--spacing-4);
  border: 0;
  border-radius: 3px;
  background: var(--lui-key-face);
  color: var(--lui-ink);
  font-family: var(--lui-font);
  font-weight: var(--lui-weight);
  font-size: var(--lui-text-medium);
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.lui-toggle--sm .lui-toggle__btn {
  font-size: var(--lui-text-small);
  padding: var(--spacing-1) var(--spacing-2);
}

.lui-toggle__icon {
  width: 1.2em;
  height: 1.2em;
}

.lui-toggle__btn--active {
  background: var(--lui-accent);
}

.lui-toggle__btn:hover:not(.lui-toggle__btn--active) {
  background: #fff;
}

.lui-toggle__btn:focus,
.lui-toggle__btn:focus-visible {
  position: relative;
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
  outline-offset: 2px;
}

@media (width <= 480px) {
  .lui-toggle--hide-label-mobile .lui-toggle__label {
    display: none;
  }
}
</style>
