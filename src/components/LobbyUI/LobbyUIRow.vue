<script setup lang="ts">
import { Music } from 'lucide-vue-next'

defineProps<{
  label?: string
  /** Keeps the label and a short control side by side on a narrow screen instead of stacking. */
  inline?: boolean
  /** Blinks a note beside the label. */
  busy?: boolean
}>()
</script>

<template>
  <div class="lui-row" :class="{ 'lui-row--inline': inline }" data-lui-row>
    <slot name="label">
      <span v-if="label" class="lui-row__label">
        {{ label }}
        <Music v-if="busy" class="lui-row__loader" aria-hidden="true" />
      </span>
    </slot>
    <div class="lui-row__control">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.lui-row {
  display: grid;
  grid-template-columns: minmax(var(--lui-label-column), auto) 1fr;
  align-items: center;
  gap: var(--spacing-3);
  width: 100%;
}

.lui-row__label {
  font-family: var(--lui-font);
  font-weight: var(--lui-weight);
  font-size: var(--lui-text-small);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  text-align: left;
}

.lui-row__control {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--spacing-2);
  flex-wrap: wrap;
  min-width: 0;
}

.lui-row__loader {
  display: inline-block;
  width: 1.2em;
  height: 1.2em;
  vertical-align: text-bottom;
  filter: var(--lui-icon-shadow);
  opacity: 0;

  /* A quick load is over before the delay, so the note does not flash. */
  animation: lui-row-blink 1s ease-in-out 0.8s infinite;
}

@keyframes lui-row-blink {
  50% {
    opacity: 1;
  }
}

@media (width <= 480px) {
  .lui-row:not(.lui-row--inline) {
    grid-template-columns: 1fr;
    gap: var(--spacing-1);
  }

  .lui-row:not(.lui-row--inline) .lui-row__control {
    justify-content: flex-start;
  }
}
</style>
