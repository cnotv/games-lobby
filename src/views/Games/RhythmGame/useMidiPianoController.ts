import { onUnmounted, ref } from 'vue'
import type { RgInstrument, RgLane } from './config'
import { formatPlayedNote, mapMidiNoteToLane } from './midiController'
import type { PlayedNote } from './types'

type MidiPianoStatus = 'idle' | 'starting' | 'connected' | 'no-device' | 'denied' | 'unsupported'

type MidiPianoDeps = {
  instrument: RgInstrument
  onPress: (lane: RgLane) => void
  onRelease: (lane: RgLane) => void
}

const NOTE_OFF = 0x80
const NOTE_ON = 0x90
/** The low half of a status byte is the channel, and every channel plays. */
const MESSAGE_TYPE_MASK = 0xf0

/**
 * Plays the lanes from a MIDI keyboard, over USB or Bluetooth, and keeps the last note played so
 * the game can show it. A key presses its lane whatever its octave.
 * @param deps The picked instrument, which sets the note map, and the lane handlers
 * @returns The connection status, the last played note and the start action
 */
export const useMidiPianoController = (deps: MidiPianoDeps) => {
  const status = ref<MidiPianoStatus>('idle')
  const lastPlayedNote = ref<PlayedNote | null>(null)
  const noteCounter = ref(0)
  const lanesByHeldNote = new Map<number, RgLane>()
  let access: MIDIAccess | null = null
  let isDestroyed = false

  const pressKey = (midi: number): void => {
    const lane = mapMidiNoteToLane(midi, deps.instrument)
    lanesByHeldNote.set(midi, lane)
    noteCounter.value++
    lastPlayedNote.value = {
      label: formatPlayedNote(midi, deps.instrument),
      lane,
      midi,
      key: noteCounter.value
    }
    deps.onPress(lane)
  }

  const releaseKey = (midi: number): void => {
    const lane = lanesByHeldNote.get(midi)
    lanesByHeldNote.delete(midi)
    if (lane !== undefined && ![...lanesByHeldNote.values()].includes(lane)) deps.onRelease(lane)
  }

  const readMessage = ({ data }: MIDIMessageEvent): void => {
    if (!data || data.length < 3) return
    const [statusByte, midi, velocity] = data
    const type = statusByte & MESSAGE_TYPE_MASK
    // Many keyboards send a key up as a note on with no velocity.
    if (type === NOTE_ON && velocity > 0) pressKey(midi)
    else if (type === NOTE_ON || type === NOTE_OFF) releaseKey(midi)
  }

  const listenToInputs = (): void => {
    if (access === null) return
    const inputs = [...access.inputs.values()]
    inputs.forEach((input) => (input.onmidimessage = readMessage))
    status.value = inputs.length > 0 ? 'connected' : 'no-device'
  }

  const start = async (): Promise<void> => {
    if (!('requestMIDIAccess' in navigator)) {
      status.value = 'unsupported'
      return
    }
    status.value = 'starting'
    const granted = await navigator.requestMIDIAccess().catch(() => null)
    if (granted === null) {
      status.value = 'denied'
      return
    }
    if (isDestroyed) return
    access = granted
    access.onstatechange = listenToInputs
    listenToInputs()
  }

  onUnmounted(() => {
    isDestroyed = true
    if (access === null) return
    access.onstatechange = null
    access.inputs.forEach((input) => (input.onmidimessage = null))
  })

  return { status, lastPlayedNote, start }
}
