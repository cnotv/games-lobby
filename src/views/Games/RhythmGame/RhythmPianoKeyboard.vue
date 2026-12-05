<script setup lang="ts">
import { computed } from 'vue'
import { PIANO_BLACK_KEY_HEIGHT_RATIO, PIANO_COLORS, PIANO_NOTE_NAME_COUNT } from './config'
import { formatMidiNoteName } from './midiController'
import { buildPianoKeys } from './pianoKeyboard'
import type { KeyTints, PianoKey, PianoRange } from './types'

const props = defineProps<{
  range: PianoRange
  tints: KeyTints
}>()

const emit = defineEmits<{
  press: [midi: number]
  release: [midi: number]
}>()

const TINT_COLORS = { held: PIANO_COLORS.heldKey, hit: PIANO_COLORS.hit, miss: PIANO_COLORS.miss }

// Laid out across 100 units, read as percentages, so corners and text never stretch. Black keys
// come last, as they lie over the white ones.
const keys = computed(() =>
  buildPianoKeys(props.range, 100).sort(
    (first, second) => Number(first.isBlack) - Number(second.isBlack)
  )
)

const readFill = (key: PianoKey): string => {
  const tint = props.tints[key.midi]
  if (tint) return TINT_COLORS[tint]
  return key.isBlack ? PIANO_COLORS.blackKey : PIANO_COLORS.whiteKey
}

const pressKey = (event: PointerEvent, midi: number): void => {
  // Captured, so a finger sliding off the key still lets that key go.
  ;(event.target as Element).setPointerCapture?.(event.pointerId)
  emit('press', midi)
}
</script>

<template>
  <svg class="rg-keyboard" role="group" aria-label="Piano keyboard">
    <g
      v-for="key in keys"
      :key="key.midi"
      :data-midi="key.midi"
      @pointerdown="pressKey($event, key.midi)"
      @pointerup="emit('release', key.midi)"
      @pointercancel="emit('release', key.midi)"
    >
      <rect
        class="rg-keyboard__key"
        :x="`${key.x}%`"
        y="-4"
        :width="`${key.width}%`"
        :height="`${(key.isBlack ? PIANO_BLACK_KEY_HEIGHT_RATIO : 1) * 100}%`"
        rx="4"
        :fill="readFill(key)"
        :stroke="PIANO_COLORS.keyEdge"
      />
      <text
        v-if="key.midi % PIANO_NOTE_NAME_COUNT === 0"
        class="rg-keyboard__name"
        :x="`${key.x + key.width / 2}%`"
        y="100%"
        dy="-12"
        :fill="PIANO_COLORS.background"
      >
        {{ formatMidiNoteName(key.midi, 'piano') }}
      </text>
    </g>
  </svg>
</template>

<style scoped>
.rg-keyboard {
  display: block;
  width: 100%;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}

.rg-keyboard__key {
  stroke-width: 1;
}

.rg-keyboard__name {
  font-family: var(--font-sans);
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-anchor: middle;
  pointer-events: none;
}
</style>
