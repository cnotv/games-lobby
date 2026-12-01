import { onUnmounted, ref } from 'vue'
import { createBassMidi, type BassMidiHandle } from '@webgamekit/bass-midi'
import { readBassStringSetup } from '@webgamekit/strudel-editor/helpers'
import type { RgInstrument, RgLane } from './config'
import { formatGuessedNote, formatPlayedNote, mapMidiNoteToLane } from './midiController'

type BassControllerStatus = 'idle' | 'starting' | 'connected' | 'denied'
type PlayedNote = { label: string; lane: RgLane; key: number; midi: number }

type BassControllerDeps = {
  instrument: RgInstrument
  onPress: (lane: RgLane, midi: number) => void
  onRelease: (lane: RgLane) => void
}

/**
 * Plays the lanes from a bass plugged into an audio interface, and keeps the last note played so
 * the game can show it. Starting asks for microphone access, so it has to follow a click.
 * @param deps The picked instrument, which sets the note map, and the lane handlers
 * @returns The connection status, the last played note and the start action
 */
export const useBassMidiController = (deps: BassControllerDeps) => {
  const status = ref<BassControllerStatus>('idle')
  const lastPlayedNote = ref<PlayedNote | null>(null)
  const noteCounter = ref(0)
  const lanesByHeldNote = new Map<number, RgLane>()
  let handle: BassMidiHandle | null = null
  let isDestroyed = false

  const start = async (): Promise<void> => {
    status.value = 'starting'
    // The Bass tab's calibration, so a note shows the string and fret it was really played at.
    const { model, stringGuessMs } = readBassStringSetup()
    const started = await createBassMidi({
      params: { stringGuessMs },
      onInharmonicity: ({ midi, inharmonicity }) => {
        const lastNote = lastPlayedNote.value
        if (model === null || lastNote === null || lastNote.midi !== midi) return
        lastPlayedNote.value = { ...lastNote, label: formatGuessedNote(midi, inharmonicity, model) }
      },
      onNoteOn: ({ midi }) => {
        const lane = mapMidiNoteToLane(midi, deps.instrument)
        lanesByHeldNote.set(midi, lane)
        noteCounter.value++
        lastPlayedNote.value = {
          label: formatPlayedNote(midi, deps.instrument),
          lane,
          midi,
          key: noteCounter.value
        }
        deps.onPress(lane, midi)
      },
      onNoteOff: ({ midi }) => {
        const heldLane = lanesByHeldNote.get(midi)
        lanesByHeldNote.delete(midi)
        if (heldLane !== undefined) deps.onRelease(heldLane)
      }
    }).catch(() => null)
    if (started === null) {
      status.value = 'denied'
      return
    }
    if (isDestroyed) {
      await started.stop()
      return
    }
    handle = started
    status.value = 'connected'
  }

  onUnmounted(() => {
    isDestroyed = true
    handle?.stop()
  })

  return { status, lastPlayedNote, start }
}
