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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-1);
  padding-block: calc(var(--spacing-2) + 0.06em) calc(var(--spacing-2) - 0.06em);
  padding-inline: var(--spacing-4);
  border: 3px solid transparent;
  background: transparent;
  color: var(--lui-text-color);
  font-family: var(--lui-font);
  font-weight: 900;
  text-shadow: var(--lui-text-shadow);
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: opacity 0.15s ease;
  border-radius: var(--lui-radius-sketch);
}

.lui-btn--cta {
  font-size: var(--lui-text-important);
  padding-inline: var(--spacing-5, 1.5rem);
}

.lui-btn--primary {
  font-size: var(--lui-text-medium);
}

.lui-btn--ghost {
  font-size: var(--lui-text-medium);
}

.lui-btn--sm {
  font-size: var(--lui-text-small);
  padding-block: calc(var(--spacing-1) + 0.06em) calc(var(--spacing-1) - 0.06em);
  padding-inline: var(--spacing-2);
}

.lui-btn--lg {
  font-size: var(--lui-text-important);
  padding-inline: var(--spacing-5, 1.5rem);
}

/* The game header is a row of these, so on a phone they shrink to leave the room to the game. */
@media (width <= 720px) {
  .lui-btn--icon {
    font-size: var(--lui-text-small);
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
  }
}

/* Icon tile: svg/icon stacked above a micro label, borderless — focus and
   hover feedback comes from the text/icon color alone. */
.lui-btn--stacked {
  flex-direction: column;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
  font-size: var(--lui-text-micro);
  line-height: 1.1;
  border: none;
}

.lui-btn :slotted(svg) {
  flex-shrink: 0;
  width: 1.6em;
  height: 1.6em;
  filter: var(--lui-icon-shadow);
}

/* Matches a glyph label such as "?" beside it: drawn about cap height and as heavy as the font,
   in a box one line tall, so the button is exactly as big as a text one. */
.lui-btn--icon :slotted(svg) {
  width: 0.9em;
  height: 1lh;
  stroke-width: 3;
}

.lui-btn--stacked :slotted(svg) {
  width: 2.4em;
  height: 2.4em;
}

.lui-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.lui-btn:hover:not(:disabled) {
  color: var(--lui-focus-color);
}

.lui-btn:focus,
.lui-btn:focus-visible {
  outline: none;
  color: var(--lui-focus-color);
  border-color: var(--lui-focus-color);
}
</style>
