<script setup lang="ts">
import { Pencil, Search, Timer } from 'lucide-vue-next'
import '@/assets/styles/lobby-ui.scss'
import { ref, computed } from 'vue'
import type { StrokeEvent, FillEvent } from '@webgamekit/canvas-editor'
import { dictionaryGetDefinition } from '@webgamekit/dictionary'
import { CanvasEditor } from '@/components/CanvasEditor'
import { BRUSH_SIZE_STORAGE_KEY, DEFAULT_BRUSH_SIZE, GUESSER_TOOLS } from './constants'

const props = defineProps<{
  isDrawer: boolean
  canDraw: boolean
  word: string | null
  maskedWord: string
  roundNumber: number
  totalRounds: number
  timeLeft: number
}>()

const emit = defineEmits<{
  stroke: [event: StrokeEvent]
  fill: [event: FillEvent]
  undo: [dataUrl: string]
  redo: [dataUrl: string]
  clear: []
}>()

const canvasEditorReference = ref<InstanceType<typeof CanvasEditor> | null>(null)
// The editor is recreated every round, so the size has to outlive it
const brushSize = ref(Number(localStorage.getItem(BRUSH_SIZE_STORAGE_KEY)) || DEFAULT_BRUSH_SIZE)

const keepBrushSize = (size: number): void => {
  brushSize.value = size
  localStorage.setItem(BRUSH_SIZE_STORAGE_KEY, String(size))
}

const wordDefinition = computed(() =>
  props.isDrawer && props.word ? dictionaryGetDefinition(props.word) : undefined
)

defineExpose({
  renderSegment: (payload: StrokeEvent) => canvasEditorReference.value?.renderSegment(payload),
  renderFill: (payload: FillEvent) => canvasEditorReference.value?.renderFill(payload),
  silentClear: () => canvasEditorReference.value?.silentClear(),
  silentRestore: (dataUrl: string) => canvasEditorReference.value?.silentRestore(dataUrl)
})
</script>

<template>
  <section class="pictionary-drawing">
    <div class="pictionary-drawing__word-banner">
      <span class="pictionary-drawing__banner-label">
        <component :is="isDrawer ? Pencil : Search" class="lui-inline-icon" aria-hidden="true" />
        {{ isDrawer ? 'Draw this' : 'Guess this' }}
      </span>
      <span
        class="pictionary-drawing__banner-word"
        :class="{ 'pictionary-drawing__banner-word--masked': !isDrawer }"
      >
        {{ isDrawer ? word : maskedWord }}
      </span>
      <span v-if="isDrawer && wordDefinition" class="pictionary-drawing__banner-def">
        {{ wordDefinition }}
      </span>
      <span class="pictionary-drawing__banner-meta">
        Round {{ roundNumber }} / {{ totalRounds }} ·
        <Timer class="lui-inline-icon" aria-hidden="true" /> {{ timeLeft }}s
      </span>
    </div>
    <CanvasEditor
      ref="canvasEditorReference"
      :interactive="canDraw"
      :show-tools="canDraw"
      :visible-tools="isDrawer ? undefined : GUESSER_TOOLS"
      :canvas-width="600"
      :canvas-height="400"
      :size="brushSize"
      @update:size="keepBrushSize"
      disable-storage
      @stroke="emit('stroke', $event)"
      @fill="emit('fill', $event)"
      @undo="emit('undo', $event)"
      @redo="emit('redo', $event)"
      @clear="emit('clear')"
    />
  </section>
</template>

<style scoped>
.pictionary-drawing {
  grid-area: main;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  justify-content: space-between;
  align-items: stretch;
  min-width: 0;
  min-height: 0;

  /* Without a width the guesser, who has no tools row, gets a canvas as narrow as the banner */
  width: 100%;
  overflow: hidden;

  --canvas-editor-flex: 1;
  --canvas-editor-min-height: 0;
  --canvas-editor-overflow: hidden;
  --canvas-editor-tools-justify: center;
  --canvas-border: 3px solid var(--game-border);
  --canvas-radius: 1.25rem;
  --canvas-shadow: 3px 3px 0 var(--game-border);
  --btn-radius: 999px;
  --swatch-radius: 50%;
}

.pictionary-drawing__word-banner {
  box-sizing: border-box;
  width: 100%;
  max-width: min(600px, 100%);
  align-self: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-1);
  padding: var(--spacing-1) var(--spacing-3);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-align: center;
  z-index: 3;
}

.pictionary-drawing__banner-label {
  font-size: var(--lui-text-small);
  text-transform: uppercase;
}

.pictionary-drawing__banner-word {
  max-width: 100%;
  font-size: var(--lui-text-important);
  letter-spacing: 0.1em;
  color: var(--lui-focus-color);
  text-transform: uppercase;
  overflow-wrap: anywhere;
  line-height: 1.15;
}

.pictionary-drawing__banner-word--masked {
  font-family: var(--font-mono);
}

.pictionary-drawing__banner-def {
  font-size: var(--lui-text-tiny);
  max-width: 36ch;
  line-height: 1.4;
}

.pictionary-drawing__banner-meta {
  font-size: var(--lui-text-tiny);
  font-variant-numeric: tabular-nums;
}

@media (width <= 720px) {
  .pictionary-drawing {
    gap: var(--spacing-1);
    min-height: 0;
  }

  .pictionary-drawing__word-banner {
    flex-flow: row wrap;
    justify-content: center;
    padding: var(--spacing-1) var(--spacing-2);
    gap: var(--spacing-1);
  }

  .pictionary-drawing__banner-def {
    display: none;
  }
}
</style>
