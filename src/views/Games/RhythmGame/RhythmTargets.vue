<script setup lang="ts">
import type { StageLane, TargetTints } from './types'

defineProps<{
  /** Laid out across 100 units, read as percentages. */
  lanes: StageLane[]
  tints: TargetTints
  /** Draws a key per lane that can be played, instead of a round mark under the lane. */
  isKeyboard: boolean
}>()

const emit = defineEmits<{
  press: [id: number]
  release: [id: number]
}>()

const VERDICT_COLORS: Partial<Record<string, string>> = { hit: '#ffd740', miss: '#ff4040' }

const pressTarget = (event: PointerEvent, id: number): void => {
  // Captured, so a finger sliding off the key still lets that key go.
  ;(event.target as Element).setPointerCapture?.(event.pointerId)
  emit('press', id)
}
</script>

<template>
  <svg class="rg-targets" :class="{ 'rg-targets--keyboard': isKeyboard }">
    <g
      v-for="lane in lanes"
      :key="lane.id"
      class="rg-targets__target"
      :class="[
        tints[lane.id] && `rg-targets__target--${tints[lane.id]}`,
        { 'rg-targets__target--overlay': lane.isOverlay }
      ]"
      :style="{ color: VERDICT_COLORS[tints[lane.id] ?? ''] ?? lane.color }"
      :data-id="lane.id"
      @pointerdown="pressTarget($event, lane.id)"
      @pointerup="emit('release', lane.id)"
      @pointercancel="emit('release', lane.id)"
    >
      <rect
        v-if="isKeyboard"
        class="rg-targets__shape"
        :x="`${lane.x}%`"
        y="6"
        :width="`${lane.width}%`"
        :height="lane.isOverlay ? '56%' : '90%'"
        rx="8"
      />
      <circle
        v-else
        class="rg-targets__shape"
        :cx="`${lane.x + lane.width / 2}%`"
        cy="100%"
        r="22"
        transform="translate(0 -40)"
      />
      <text
        class="rg-targets__label"
        :x="`${lane.x + lane.width / 2}%`"
        y="100%"
        :dy="isKeyboard ? -20 : -40"
      >
        {{ lane.label }}
      </text>
    </g>
  </svg>
</template>

<style scoped>
.rg-targets {
  display: block;
  width: 100%;
  overflow: visible;
  pointer-events: none;
  user-select: none;
}

.rg-targets--keyboard {
  pointer-events: auto;
  touch-action: none;
  cursor: pointer;
}

.rg-targets__shape {
  fill: transparent;
  stroke: currentcolor;
  stroke-opacity: 0.4;
  stroke-width: 1.5;
}

/* Solid, so a black key hides the white keys under it and the gaps between them still play. */
.rg-targets--keyboard .rg-targets__shape {
  fill: #12121f;
}

.rg-targets--keyboard .rg-targets__target--overlay .rg-targets__shape {
  fill: #07070f;
}

.rg-targets__target--held,
.rg-targets__target--hit,
.rg-targets__target--miss {
  filter: drop-shadow(0 0 12px currentcolor);
}

.rg-targets__target--held .rg-targets__shape,
.rg-targets__target--hit .rg-targets__shape,
.rg-targets__target--miss .rg-targets__shape,
.rg-targets--keyboard .rg-targets__target--held .rg-targets__shape,
.rg-targets--keyboard .rg-targets__target--hit .rg-targets__shape,
.rg-targets--keyboard .rg-targets__target--miss .rg-targets__shape {
  fill: currentcolor;
  fill-opacity: 0.45;
  stroke-opacity: 1;
  stroke-width: 4;
}

.rg-targets__label {
  font-family: var(--font-sans);
  font-size: var(--font-size-sm);
  font-weight: 700;
  fill: currentcolor;
  text-anchor: middle;
  dominant-baseline: middle;
  pointer-events: none;
}

.rg-targets__target--held .rg-targets__label {
  fill: #fff;
}
</style>
