<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRhythmGame } from './useRhythmGame'
import { useBassMidiController } from './useBassMidiController'
import { useMidiPianoController } from './useMidiPianoController'
import RhythmPianoKeyboard from './RhythmPianoKeyboard.vue'
import { buildPianoKeys, findShownKey } from './pianoKeyboard'
import { isBassHeard, readRhythmBassPlayback } from './rhythmBassPlayback'
import { findStringInstrument, readLaneCount } from './stringInstrument'
import { isTouchScreen } from '@/components/ControlsMapper/useControlAvailability'
import { Pause, Play } from 'lucide-vue-next'
import { LobbyUIIconButton } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import {
  type RgLane,
  type RgSong,
  type RgDifficulty,
  type RgInstrument,
  type RhythmNote,
  MIDI_PIANO_NOTICES,
  PIANO_KEYBOARD_HEIGHT_RATIO
} from './config'
import type { RgPlayInstrument } from './types'
import type { RgScore } from '@/stores/rhythmGame'
import type { ScheduledNote } from '@webgamekit/audio'

const props = defineProps<{
  song: RgSong
  difficulty: RgDifficulty
  holdNotes: boolean
  learningMode: boolean
  playInstrument: RgPlayInstrument
  instrument: RgInstrument
  startAt: number
  customNotes?: RhythmNote[] | null
  backgroundNotes?: ScheduledNote[] | null
  customStrudelCode?: string | null
  customStrudelTrack?: string | null
  isStrudelTrackMuted?: boolean
  customTempoRate?: number
  songName?: string
  opponentName?: string
  opponentScore?: number
  isPaused: boolean
}>()

const emit = defineEmits<{
  scoreUpdate: [data: RgScore]
  songEnd: []
  togglePause: []
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
const gameContainer = ref<HTMLDivElement | null>(null)
const countdownValue = ref<number | null>(null)
let controls: { destroyControls: () => void } | null = null

const isPianoView = props.playInstrument === 'piano'
// Read once as the round starts: the lobby, where it is set, is closed from here on.
const stringsPlayed = findStringInstrument(props.playInstrument)
const bassPlayback = readRhythmBassPlayback(stringsPlayed !== null)
const isGuitarPlayed = stringsPlayed === 'guitar'
const laneCount = readLaneCount(props.playInstrument)

const game = useRhythmGame({
  isPianoView,
  playInstrument: props.playInstrument,
  areLettersHidden: props.playInstrument === 'keys' && isTouchScreen(),
  canvas,
  song: props.song,
  difficulty: props.difficulty,
  holdNotes: props.holdNotes,
  learningMode: props.learningMode,
  instrument: props.instrument,
  startAt: props.startAt,
  customNotes: props.customNotes,
  backgroundNotes: props.backgroundNotes,
  customStrudelCode: props.customStrudelCode,
  customStrudelTrack: props.customStrudelTrack,
  isStrudelTrackMuted: props.isStrudelTrackMuted,
  isOwnBassHeard: isBassHeard(bassPlayback),
  customTempoRate: props.customTempoRate,
  onNotesDue: (midiNotes) => midiPiano.lightKeys(midiNotes),
  onScoreUpdate: (data) => emit('scoreUpdate', data),
  onSongEnd: () => emit('songEnd')
})

const pressLaneFromInstrument = (lane: RgLane, midi?: number): void => {
  game.laneActive.value = game.laneActive.value.map((_, i) => i === lane) as boolean[]
  game.pressLane(lane, midi)
}

const releaseLaneFromInstrument = (lane: RgLane): void => {
  game.laneActive.value = game.laneActive.value.map((_, i) =>
    i === lane ? false : game.laneActive.value[i]
  ) as boolean[]
  game.releaseLane(lane)
}

const bass = useBassMidiController({
  instrument: props.instrument,
  plugged: isGuitarPlayed ? 'guitar' : 'bass',
  playback: bassPlayback,
  onPress: pressLaneFromInstrument,
  onRelease: releaseLaneFromInstrument
})

const midiPiano = useMidiPianoController({ onPress: game.pressKey, onRelease: game.releaseKey })

// Only the picked instrument is ever started, so at most one of the two has a note.
const playedNote = computed(() => bass.lastPlayedNote.value ?? midiPiano.lastPlayedNote.value)

// A share of the width: over the played key on a keyboard, over the played lane otherwise.
const playedNotePosition = computed(() => {
  const note = playedNote.value
  if (note === null) return 0
  if (!isPianoView) return (note.lane + 0.5) / laneCount
  const shownKey = findShownKey(game.pianoRange.value, note.midi)
  const key = buildPianoKeys(game.pianoRange.value, 1).find(({ midi }) => midi === shownKey)
  return key ? key.x + key.width / 2 : 0
})

// Nothing to pause until the countdown is over and the song is loaded.
const canPause = computed(() => countdownValue.value === null && game.songDurationMs.value > 0)

// A pause asked for during the countdown, by the leave dialog, lands once there is a round to hold.
watch(
  () => props.isPaused && canPause.value,
  (isPaused) => (isPaused ? game.pause() : void game.resume())
)

const midiPianoNotice = computed(() => MIDI_PIANO_NOTICES[midiPiano.status.value] ?? null)

const resizeCanvas = (): void => {
  const element = canvas.value
  if (!element) return
  element.width = element.offsetWidth
  element.height = element.offsetHeight
}

const laneAt = (clientX: number): RgLane | null => {
  const element = canvas.value
  if (!element) return null
  const { left, width } = element.getBoundingClientRect()
  return Math.min(
    laneCount - 1,
    Math.max(0, Math.floor(((clientX - left) / width) * laneCount))
  ) as RgLane
}

const pressLaneAt = (clientX: number): void => {
  const lane = laneAt(clientX)
  if (lane === null) return
  game.laneActive.value = game.laneActive.value.map((_, i) => i === lane) as boolean[]
  game.pressLane(lane)
  setTimeout(() => {
    game.laneActive.value = game.laneActive.value.map((_, i) =>
      i === lane ? false : game.laneActive.value[i]
    ) as boolean[]
  }, 120)
}

const releaseLaneAt = (clientX: number): void => {
  const lane = laneAt(clientX)
  if (lane !== null) game.releaseLane(lane)
}

// The drawn keyboard takes its own presses.
const handleCanvasMouseDown = (event: MouseEvent): void => {
  if (!isPianoView) pressLaneAt(event.clientX)
}
const handleCanvasMouseUp = (event: MouseEvent): void => {
  if (!isPianoView) releaseLaneAt(event.clientX)
}

const handleCanvasTouch = (event: TouchEvent): void => {
  event.preventDefault()
  if (isPianoView) return
  ;[...event.changedTouches].forEach((t) => pressLaneAt(t.clientX))
}

const handleCanvasTouchEnd = (event: TouchEvent): void => {
  event.preventDefault()
  if (isPianoView) return
  ;[...event.changedTouches].forEach((t) => releaseLaneAt(t.clientX))
}

onMounted(async () => {
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  // Four lane keys cannot play a keyboard.
  if (!isPianoView) controls = game.mountControls(gameContainer.value)
  // The Start click that opened this round still counts as the gesture the microphone needs.
  if (stringsPlayed) void bass.start()
  if (props.playInstrument === 'piano') void midiPiano.start()
  // Before the countdown, so the song is loaded and scheduled by the time it reaches its first beat.
  game.init()

  const delay = Math.max(0, props.startAt - Date.now())
  if (delay >= 3000) countdownValue.value = 3
  if (delay >= 2000)
    setTimeout(() => {
      countdownValue.value = 2
    }, delay - 2000)
  if (delay >= 1000)
    setTimeout(() => {
      countdownValue.value = 1
    }, delay - 1000)

  await new Promise<void>((r) => setTimeout(r, delay))
  countdownValue.value = 0
  await new Promise<void>((r) => setTimeout(r, 400))
  countdownValue.value = null
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCanvas)
  controls?.destroyControls()
  game.destroy()
})
</script>

<template>
  <div ref="gameContainer" class="rg-game" tabindex="0">
    <div class="rg-game__hud">
      <div class="rg-game__hud-left">
        <span class="rg-game__label">Score</span>
        <span class="rg-game__value">{{ game.score.value.toLocaleString() }}</span>
      </div>
      <div class="rg-game__hud-center">
        <span class="rg-game__song-label">{{ (songName || song).toUpperCase() }}</span>
      </div>
      <div v-if="opponentName" class="rg-game__hud-right">
        <span class="rg-game__label">{{ opponentName }}</span>
        <span class="rg-game__value">{{ (opponentScore ?? 0).toLocaleString() }}</span>
      </div>
      <LobbyUIIconButton
        size="sm"
        :disabled="!canPause"
        :aria-label="isPaused ? 'Resume' : 'Pause'"
        @click="emit('togglePause')"
      >
        <component :is="isPaused ? Play : Pause" aria-hidden="true" />
      </LobbyUIIconButton>
    </div>

    <div v-if="game.songDurationMs.value > 0" class="rg-game__progress">
      <div class="rg-game__progress-fill" :style="{ width: `${game.progressPct.value * 100}%` }" />
    </div>

    <div class="rg-game__canvas-wrap">
      <canvas
        ref="canvas"
        class="rg-game__canvas"
        @mousedown="handleCanvasMouseDown"
        @mouseup="handleCanvasMouseUp"
        @touchstart="handleCanvasTouch"
        @touchend="handleCanvasTouchEnd"
        @touchcancel="handleCanvasTouchEnd"
      />
      <RhythmPianoKeyboard
        v-if="isPianoView"
        class="rg-game__keyboard"
        :style="{ height: `${PIANO_KEYBOARD_HEIGHT_RATIO * 100}%` }"
        :range="game.pianoRange.value"
        :tints="game.keyTints.value"
        @press="game.pressKey"
        @release="game.releaseKey"
      />
      <Transition name="rg-countdown">
        <div v-if="countdownValue !== null" class="rg-game__countdown">
          {{ countdownValue === 0 ? 'GO!' : countdownValue }}
        </div>
      </Transition>
      <div v-if="isPaused" class="rg-game__paused" role="status">Paused</div>
      <div
        v-if="playedNote"
        :key="`note-${playedNote.key}`"
        class="rg-game__played-note"
        :style="{ left: `${playedNotePosition * 100}%` }"
      >
        {{ playedNote.label }}
      </div>
      <p v-if="midiPianoNotice" class="rg-game__notice" role="status">{{ midiPianoNotice }}</p>
      <div
        v-if="game.lastHit.value"
        :key="game.hitKey.value"
        class="rg-game__hit-text"
        :class="`rg-game__hit-text--${game.lastHit.value}`"
      >
        {{
          game.lastHit.value === 'perfect'
            ? 'PERFECT!'
            : game.lastHit.value === 'good'
              ? 'GOOD!'
              : 'MISS'
        }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.rg-game {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: var(--radius-lg, 1.25rem);
  border: 2px solid var(--game-border);
  box-shadow: 4px 4px 0 var(--game-border);
  background: #07070f;
  outline: none;
}

.rg-game__hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-2) var(--spacing-3);
  background: rgb(255, 255, 255, 0.04);
  border-bottom: 1px solid rgb(255, 255, 255, 0.08);
  flex-shrink: 0;
  gap: var(--spacing-2);
}

.rg-game__hud-left,
.rg-game__hud-right,
.rg-game__hud-center {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
}

.rg-game__hud-center {
  flex-direction: column;
  gap: 2px;
  text-align: center;
}

.rg-game__label {
  font-size: var(--font-size-xs);
  font-weight: 700;
  color: rgb(255, 255, 255, 0.4);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.rg-game__value {
  font-size: var(--font-size-md, 1rem);
  font-weight: 900;
  color: #fff;
  min-width: 5ch;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.rg-game__song-label {
  font-size: var(--font-size-xs);
  font-weight: 900;
  color: #fff;
  letter-spacing: 0.08em;
}

.rg-game__difficulty {
  font-size: 10px;
  color: rgb(255, 255, 255, 0.4);
  text-transform: capitalize;
}

.rg-game__progress {
  height: 3px;
  background: rgb(255 255 255 / 8%);
  flex-shrink: 0;
}

.rg-game__progress-fill {
  height: 100%;
  background: var(--game-accent, #00e5ff);
  transition: width 0.1s linear;
}

.rg-game__canvas-wrap {
  flex: 1;
  min-height: 0;
  position: relative;
}

.rg-game__canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.rg-game__keyboard {
  position: absolute;
  bottom: 0;
  left: 0;
}

.rg-game__countdown {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 6rem;
  font-weight: 900;
  font-family: var(--font-sans);
  color: #fff;
  text-shadow: 0 0 40px var(--game-accent, #00e5ff);
  pointer-events: none;
  z-index: 10;
}

.rg-game__paused {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 60%);
  font-family: var(--lui-font);
  font-size: var(--lui-text-medium);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  z-index: 11;
}

.rg-countdown-enter-active,
.rg-countdown-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.rg-countdown-enter-from {
  opacity: 0;
  transform: scale(1.5);
}

.rg-countdown-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

.rg-game__played-note {
  position: absolute;
  top: 70%;
  transform: translateX(-50%);
  font-family: var(--lui-font);
  font-size: var(--lui-text-medium);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  pointer-events: none;
  z-index: 5;
  animation: rg-played-note-fade 0.8s ease forwards;
}

@keyframes rg-played-note-fade {
  0% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

.rg-game__notice {
  position: absolute;
  top: var(--spacing-2);
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-align: center;
  pointer-events: none;
  z-index: 5;
}

.rg-game__hit-text {
  position: absolute;
  left: 50%;
  top: 78%;
  font-size: 1.4rem;
  font-weight: 900;
  font-family: var(--font-sans);
  letter-spacing: 0.08em;
  pointer-events: none;
  z-index: 5;
  text-shadow: 0 0 16px currentcolor;
  animation: rg-hit-fade 0.5s ease forwards;
}

.rg-game__hit-text--perfect {
  color: #ffd740;
}

.rg-game__hit-text--good {
  color: #69ff47;
}

.rg-game__hit-text--miss {
  color: #ff4040;
}

@keyframes rg-hit-fade {
  0% {
    opacity: 1;
    transform: translateX(-50%) translateY(-80%) scale(0.8);
  }

  25% {
    opacity: 1;
    transform: translateX(-50%) translateY(-100%) scale(1.05);
  }

  100% {
    opacity: 0;
    transform: translateX(-50%) translateY(-140%);
  }
}
</style>
