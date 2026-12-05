<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'ghost'
    size?: 'sm' | 'md'
    disabled?: boolean
  }>(),
  { variant: 'ghost', size: 'md', disabled: false }
)
</script>

<template>
  <button
    class="lui-icon-btn"
    :class="[`lui-icon-btn--${variant}`, `lui-icon-btn--${size}`]"
    type="button"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<style scoped>
.lui-icon-btn {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2.2em;
  height: 2.2em;
  padding: 0;
  border: var(--lui-seam-width) solid var(--lui-seam);
  border-radius: var(--lui-radius);
  background: var(--lui-key-face);
  color: var(--lui-ink);
  cursor: pointer;
  line-height: 1;
}

.lui-icon-btn::before {
  content: '';
  position: absolute;
  inset: 3px;
  z-index: -1;
  border: 1px solid var(--lui-dimple-rim);
  border-radius: 50%;
  background: var(--lui-dimple-flat);
}

.lui-icon-btn--sm {
  width: 1.9em;
  height: 1.9em;
}

.lui-icon-btn--primary::before {
  background: var(--lui-dimple);
  box-shadow: var(--lui-dimple-shadow);
}

.lui-icon-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.lui-icon-btn:hover:not(:disabled)::before {
  filter: brightness(1.05);
}

.lui-icon-btn:focus,
.lui-icon-btn:focus-visible {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
  outline-offset: 2px;
}
</style>
