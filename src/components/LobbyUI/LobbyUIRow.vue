<script setup lang="ts">
import type { Component } from 'vue'
import { Music } from 'lucide-vue-next'

defineProps<{
  label?: string
  /** Drawn before the label. */
  icon?: Component
  /** Blinks a note beside the label. */
  busy?: boolean
}>()
</script>

<template>
  <div class="lui-row" data-lui-row>
    <slot name="label">
      <span v-if="label" class="lui-row__label">
        <component :is="icon" v-if="icon" class="lui-row__icon" aria-hidden="true" />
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

  /* Top aligned so labels drawn under a slider's track push the next row down, not the name. */
  align-items: start;
  gap: var(--spacing-3);
  width: 100%;
}

.lui-row__label {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-2);
  min-height: 1.5rem;
  font-family: var(--lui-font);
  font-weight: 900;
  font-size: var(--lui-text-small);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  text-align: left;
}

.lui-row__icon {
  flex-shrink: 0;
  width: 1.4em;
  height: 1.4em;
  filter: var(--lui-icon-shadow);
}

.lui-row__control {
  display: flex;
  align-items: flex-start;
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
</style>
