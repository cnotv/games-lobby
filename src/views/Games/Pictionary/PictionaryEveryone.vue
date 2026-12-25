<script setup lang="ts">
import { Check, Pencil, Timer } from 'lucide-vue-next'
import '@/assets/styles/lobby-ui.scss'
import { computed, ref, shallowRef, type ComponentPublicInstance } from 'vue'
import type { StrokeEvent, FillEvent, DrawingTool } from '@webgamekit/canvas-editor'
import type { PictionaryGuessLimit, PictionaryPlayer } from '@/stores/pictionary'
import { CanvasEditor } from '@/components/CanvasEditor'
import CanvasEditorTools from '@/components/CanvasEditor/CanvasEditorTools.vue'
import { DEFAULT_BRUSH_SIZE } from './constants'
import { maskWord } from './pictionaryEveryone'

// Download and redo are left out so the toolbar stays on one row on a phone
const TOOLS = ['brush', 'eraser', 'fill', 'color', 'size', 'undo', 'clear'] as const

const props = defineProps<{
  playerList: PictionaryPlayer[]
  localPeerId: string
  words: Record<string, string>
  solves: Record<string, string[]>
  guessLimit: PictionaryGuessLimit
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

type EditorHandle = InstanceType<typeof CanvasEditor>

const editors = new Map<string, EditorHandle>()
const ownEditor = shallowRef<EditorHandle | null>(null)
const tool = ref<DrawingTool>('brush')
const color = ref('#000000')
const size = ref(DEFAULT_BRUSH_SIZE)

const registerEditor = (
  ownerId: string,
  element: Element | ComponentPublicInstance | null
): void => {
  if (element) editors.set(ownerId, element as EditorHandle)
  else editors.delete(ownerId)
  if (ownerId === props.localPeerId) ownEditor.value = (element as EditorHandle | null) ?? null
}

// The local player first, so their own canvas and tools are where they look
const orderedPlayers = computed(() => [
  ...props.playerList.filter(({ id }) => id === props.localPeerId),
  ...props.playerList.filter(({ id }) => id !== props.localPeerId)
])

const solvedByMe = computed(() => props.solves[props.localPeerId] ?? [])
const ownWord = computed(() => props.words[props.localPeerId] ?? '')
const guessSpent = computed(() => props.guessLimit === 'one' && solvedByMe.value.length > 0)

// The player's own word is in the banner, so only other players' words are captioned
const captionFor = (ownerId: string): string => {
  const word = props.words[ownerId] ?? ''
  return solvedByMe.value.includes(ownerId) ? word : maskWord(word)
}

defineExpose({
  renderSegment: (ownerId: string, payload: StrokeEvent) =>
    editors.get(ownerId)?.renderSegment(payload),
  renderFill: (ownerId: string, payload: FillEvent) => editors.get(ownerId)?.renderFill(payload),
  silentRestore: (ownerId: string, dataUrl: string) => editors.get(ownerId)?.silentRestore(dataUrl),
  silentClear: (ownerId?: string) =>
    ownerId
      ? editors.get(ownerId)?.silentClear()
      : editors.forEach((editor) => editor.silentClear())
})
</script>

<template>
  <section class="pictionary-everyone">
    <div class="pictionary-everyone__banner">
      <span class="pictionary-everyone__label">
        <Pencil class="lui-inline-icon" aria-hidden="true" />
        Draw this
      </span>
      <span class="pictionary-everyone__word">{{ ownWord }}</span>
      <span class="pictionary-everyone__meta">
        <template v-if="guessLimit === 'one'">
          {{ guessSpent ? 'Guess spent' : 'Guess one' }} ·
        </template>
        {{ roundNumber }} / {{ totalRounds }} · <Timer class="lui-inline-icon" aria-hidden="true" />
        {{ timeLeft }}s
      </span>
    </div>
    <div class="pictionary-everyone__board">
      <figure
        v-for="player in orderedPlayers"
        :key="player.id"
        class="pictionary-everyone__tile"
        :class="{ 'pictionary-everyone__tile--own': player.id === localPeerId }"
      >
        <figcaption class="pictionary-everyone__caption">
          <span class="pictionary-everyone__dot" :style="{ background: player.color }" />
          <span class="pictionary-everyone__name">{{ player.name }}</span>
          <span v-if="player.id !== localPeerId" class="pictionary-everyone__masked">{{
            captionFor(player.id)
          }}</span>
          <Check
            v-if="solvedByMe.includes(player.id)"
            class="lui-inline-icon"
            aria-label="Solved"
          />
        </figcaption>
        <div class="pictionary-everyone__canvas">
          <CanvasEditor
            :ref="(element) => registerEditor(player.id, element)"
            :interactive="player.id === localPeerId"
            :show-tools="false"
            :tool="tool"
            :color="color"
            :size="size"
            :canvas-width="600"
            :canvas-height="400"
            disable-storage
            @stroke="emit('stroke', $event)"
            @fill="emit('fill', $event)"
            @undo="emit('undo', $event)"
            @redo="emit('redo', $event)"
            @clear="emit('clear')"
          />
        </div>
      </figure>
    </div>
    <CanvasEditorTools
      v-if="ownEditor"
      class="pictionary-everyone__tools"
      v-model:tool="tool"
      v-model:color="color"
      v-model:size="size"
      :visible-tools="TOOLS"
      :can-undo="ownEditor.canUndo"
      :can-redo="ownEditor.canRedo"
      slot-name="pictionary-everyone"
      :get-snapshot="ownEditor.getSnapshot"
      @undo="ownEditor.undo()"
      @redo="ownEditor.redo()"
      @clear="ownEditor.clear()"
    />
  </section>
</template>

<style scoped>
.pictionary-everyone {
  grid-area: main;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  min-width: 0;
  min-height: 0;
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

.pictionary-everyone__banner {
  display: flex;
  flex-flow: row wrap;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-1) var(--spacing-2);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-align: center;
}

.pictionary-everyone__label,
.pictionary-everyone__meta {
  font-size: var(--lui-text-small);
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}

.pictionary-everyone__word {
  font-size: var(--lui-text-medium);
  letter-spacing: 0.1em;
  color: var(--lui-focus-color);
  text-transform: uppercase;
}

.pictionary-everyone__board {
  /* Sized by its tiles, so the toolbar sits right under the canvases */
  flex: 0 1 auto;
  min-height: 0;
  overflow: auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
  align-content: start;
  gap: var(--spacing-2);
}

.pictionary-everyone__tile {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
  margin: 0;
}

.pictionary-everyone__canvas {
  /* The canvas measures its box, so the box takes its height from the canvas ratio */
  aspect-ratio: 3 / 2;
  display: flex;
}

.pictionary-everyone__tools {
  flex: none;
}

@media (width <= 720px) {
  /* Your canvas takes the width, the others sit small beneath it */
  .pictionary-everyone__board {
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: var(--spacing-1);
  }

  .pictionary-everyone__tile--own {
    grid-column: 1 / -1;
  }
}

.pictionary-everyone__caption {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
  font-family: var(--lui-font);
  font-size: var(--lui-text-tiny);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
}

.pictionary-everyone__dot {
  width: 0.75em;
  height: 0.75em;
  border-radius: 50%;
}

.pictionary-everyone__name {
  max-width: 10em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pictionary-everyone__masked {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
  letter-spacing: 0.1em;
}
</style>
