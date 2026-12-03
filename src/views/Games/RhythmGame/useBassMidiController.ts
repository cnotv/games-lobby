import { onUnmounted, ref } from 'vue'
import { createBassMidi, type BassMidiHandle } from '@webgamekit/bass-midi'
import {
  createBassSynthPlayer,
  readBassStringSetup,
  type StrudelBassPlayback
} from '@webgamekit/strudel-editor/helpers'
import { RHYTHM_BASS_SYNTH_SOUND, type RgInstrument, type RgLane } from './config'
import { formatGuessedNote, formatPlayedNote, mapMidiNoteToLane } from './midiController'
import type { PlayedNote } from './types'

type BassControllerStatus = 'idle' | 'starting' | 'connected' | 'denied'

type BassControllerDeps = {
  instrument: RgInstrument
  /** How the player's bass is heard, as set in the lobby's Bass section. */
  playback: StrudelBassPlayback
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
  const synth = createBassSynthPlayer({
    readSound: () => RHYTHM_BASS_SYNTH_SOUND,
    readVolume: () => deps.playback.synthVolume,
    onError: (error) => console.warn('The bass synth could not play', error)
  })

  const start = async (): Promise<void> => {
    // Before the first await, so the click that started the round unlocks the synth's audio.
    synth.prepare()
    status.value = 'starting'
    // The Bass tab's calibration, so a note shows the string and fret it was really played at.
    const { model, stringGuessMs } = readBassStringSetup()
    const started = await createBassMidi({
      params: { stringGuessMs },
      monitorVolume: deps.playback.monitorVolume,
      onInharmonicity: ({ midi, inharmonicity }) => {
        const lastNote = lastPlayedNote.value
        if (model === null || lastNote === null || lastNote.midi !== midi) return
        lastPlayedNote.value = { ...lastNote, label: formatGuessedNote(midi, inharmonicity, model) }
      },
      onNoteOn: ({ midi, velocity }) => {
        synth.noteOn(midi, velocity)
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
        synth.noteOff()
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
    synth.noteOff()
    handle?.stop()
  })

  return { status, lastPlayedNote, start }
}
