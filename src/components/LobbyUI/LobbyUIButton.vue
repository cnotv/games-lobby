<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'cta' | 'primary' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    disabled?: boolean
    autofocus?: boolean
    stacked?: boolean
    /** An icon in place of a label, drawn at the size and weight of the button's text. */
    icon?: boolean
  }>(),
  {
    variant: 'primary',
    size: 'md',
    disabled: false,
    autofocus: false,
    stacked: false,
    icon: false
  }
)
</script>

<template>
  <button
    class="lui-btn"
    :class="[
      `lui-btn--${variant}`,
      `lui-btn--${size}`,
      { 'lui-btn--stacked': stacked, 'lui-btn--icon': icon }
    ]"
    type="button"
    :disabled="disabled"
    :autofocus="autofocus"
  >
    <slot />
  </button>
</template>

<style scoped>
.lui-btn {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-1);
  padding: var(--spacing-3) var(--spacing-5, 1.5rem);
  border: var(--lui-seam-width) solid var(--lui-seam);
  border-radius: var(--lui-radius);
  background: var(--lui-key-face-raised);
  color: var(--lui-ink);
  font-family: var(--lui-font);
  font-weight: var(--lui-weight);
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* The pressed dimple under the label. */
.lui-btn::before {
  content: '';
  position: absolute;
  inset: 4px;
  z-index: -1;
  border: 1px solid var(--lui-dimple-rim);
  border-radius: 999px;
  background: var(--lui-dimple);
  box-shadow: var(--lui-dimple-shadow);
}

.lui-btn--cta {
  border-width: 3px;
  border-radius: 5px;
  font-size: var(--lui-text-important);
  font-weight: 500;
  padding-inline: var(--spacing-6, 2rem);
}

.lui-btn--cta::before {
  inset: 5px;
  border-color: var(--lui-cap-rim);
  background: var(--lui-cap);
  box-shadow: var(--lui-cap-shadow);
}

.lui-btn--primary {
  font-size: var(--lui-text-medium);
}

.lui-btn--ghost {
  font-size: var(--lui-text-medium);
}

.lui-btn--ghost::before {
  background: var(--lui-dimple-flat);
  box-shadow: none;
}

.lui-btn--sm {
  font-size: var(--lui-text-small);
  padding: var(--spacing-2) var(--spacing-3);
}

.lui-btn--lg {
  font-size: var(--lui-text-important);
}

/* Icon tile: an icon stacked above a micro label, a plain key with no dimple. */
.lui-btn--stacked {
  flex-direction: column;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
  font-size: var(--lui-text-micro);
  line-height: 1.1;
}

.lui-btn--stacked::before {
  display: none;
}

.lui-btn :slotted(svg) {
  flex-shrink: 0;
  width: 1.4em;
  height: 1.4em;
  stroke-width: 1.5;
}

/* In a box one line tall, so an icon button is exactly as big as a text one. */
.lui-btn--icon {
  padding-inline: var(--spacing-3);
}

.lui-btn--icon :slotted(svg) {
  width: 1em;
  height: 1lh;
}

.lui-btn--stacked :slotted(svg) {
  width: 2.4em;
  height: 2.4em;
}

.lui-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.lui-btn:hover:not(:disabled)::before {
  filter: brightness(1.05);
}

.lui-btn:active:not(:disabled)::before {
  transform: translateY(1px);
  box-shadow: none;
}

.lui-btn:focus,
.lui-btn:focus-visible {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
  outline-offset: 2px;
}
</style>
