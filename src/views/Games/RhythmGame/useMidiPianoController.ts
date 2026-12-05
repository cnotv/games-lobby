import { onUnmounted, ref } from 'vue'
import { LIGHT_KEYBOARD_RANGE } from './config'
import { formatMidiNoteName } from './midiController'
import { findShownKey, getPianoLane } from './pianoKeyboard'
import type { PlayedNote } from './types'

type MidiPianoStatus = 'idle' | 'starting' | 'connected' | 'no-device' | 'denied' | 'unsupported'

type MidiPianoDeps = {
  onPress: (midi: number) => void
  onRelease: (midi: number) => void
}

const NOTE_OFF = 0x80
const NOTE_ON = 0x90
/** The low half of a status byte is the channel, and every channel plays. */
const MESSAGE_TYPE_MASK = 0xf0
const CONTROL_CHANGE = 0xb0
const CHANNEL_VOLUME = 7
/** The volume a MIDI channel starts at, given back when the round closes. */
const DEFAULT_CHANNEL_VOLUME = 100
const FULL_VELOCITY = 127

/**
 * Reads the keys of a MIDI keyboard, over USB or Bluetooth, keeps the last note played so the
 * game can show it, and lights keys on a keyboard that can.
 * @param deps The key handlers
 * @returns The connection status, the last played note, and the start and light actions
 */
export const useMidiPianoController = (deps: MidiPianoDeps) => {
  const status = ref<MidiPianoStatus>('idle')
  const lastPlayedNote = ref<PlayedNote | null>(null)
  const noteCounter = ref(0)
  const heldNotes = new Set<number>()
  let access: MIDIAccess | null = null
  let isDestroyed = false

  const pressKey = (midi: number): void => {
    heldNotes.add(midi)
    noteCounter.value++
    lastPlayedNote.value = {
      label: formatMidiNoteName(midi, 'piano'),
      lane: getPianoLane(midi),
      midi,
      key: noteCounter.value
    }
    deps.onPress(midi)
  }

  const releaseKey = (midi: number): void => {
    if (heldNotes.delete(midi)) deps.onRelease(midi)
  }

  const readMessage = ({ data }: MIDIMessageEvent): void => {
    if (!data || data.length < 3) return
    const [statusByte, midi, velocity] = data
    const type = statusByte & MESSAGE_TYPE_MASK
    // Many keyboards send a key up as a note on with no velocity.
    if (type === NOTE_ON && velocity > 0) pressKey(midi)
    else if (type === NOTE_ON || type === NOTE_OFF) releaseKey(midi)
  }

  const litKeys = new Set<number>()
  let isLightChannelMuted = false

  // Every status byte is on channel 1, the one a Yamaha EZ keyboard lights its keys for.
  const sendToOutputs = (message: number[]): void =>
    access?.outputs.forEach((output) => output.send(message))

  const lightKeys = (midiNotes: number[]): void => {
    const wanted = new Set(midiNotes.map((midi) => findShownKey(LIGHT_KEYBOARD_RANGE, midi)))
    const toDarken = [...litKeys].filter((midi) => !wanted.has(midi))
    const toLight = [...wanted].filter((midi) => !litKeys.has(midi))
    // The channel is silenced first, so a lit key shows the note without playing it.
    if (toLight.length > 0 && !isLightChannelMuted) {
      sendToOutputs([CONTROL_CHANGE, CHANNEL_VOLUME, 0])
      isLightChannelMuted = true
    }
    toDarken.forEach((midi) => {
      litKeys.delete(midi)
      sendToOutputs([NOTE_OFF, midi, 0])
    })
    toLight.forEach((midi) => {
      litKeys.add(midi)
      sendToOutputs([NOTE_ON, midi, FULL_VELOCITY])
    })
  }

  const restoreLights = (): void => {
    lightKeys([])
    if (isLightChannelMuted) sendToOutputs([CONTROL_CHANGE, CHANNEL_VOLUME, DEFAULT_CHANNEL_VOLUME])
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
    restoreLights()
    access.onstatechange = null
    access.inputs.forEach((input) => (input.onmidimessage = null))
  })

  return { status, lastPlayedNote, start, lightKeys }
}
