import { onUnmounted, ref } from 'vue'
import type { RgInstrument, RgLane } from './config'
import { formatMidiNoteName, mapMidiNoteToLane, parseMidiNoteMessage } from './midiController'

type MidiControllerStatus = 'idle' | 'connected' | 'unsupported' | 'denied'
type PlayedNote = { name: string; lane: RgLane; key: number }

type MidiControllerDeps = {
  instrument: RgInstrument
  onPress: (lane: RgLane) => void
  onRelease: (lane: RgLane) => void
}

/**
 * Plays the lanes from a MIDI instrument such as a bass, and keeps the last note played so the
 * game can show it by name. Access is requested only when the player asks, because browsers
 * show a permission prompt for it.
 * @param deps The picked instrument, which sets the note map, and the lane handlers
 * @returns The connection status, the last played note and the connect action
 */
export const useMidiController = (deps: MidiControllerDeps) => {
  const status = ref<MidiControllerStatus>('idle')
  const lastPlayedNote = ref<PlayedNote | null>(null)
  const noteCounter = ref(0)
  const lanesByHeldNote = new Map<number, RgLane>()
  let midiAccess: MIDIAccess | null = null

  const handleMessage = (event: MIDIMessageEvent): void => {
    const noteEvent = parseMidiNoteMessage(event.data)
    if (noteEvent === null) return
    if (noteEvent.kind === 'off') {
      const heldLane = lanesByHeldNote.get(noteEvent.midiNote)
      lanesByHeldNote.delete(noteEvent.midiNote)
      if (heldLane !== undefined) deps.onRelease(heldLane)
      return
    }
    const lane = mapMidiNoteToLane(noteEvent.midiNote, deps.instrument)
    lanesByHeldNote.set(noteEvent.midiNote, lane)
    noteCounter.value++
    lastPlayedNote.value = {
      name: formatMidiNoteName(noteEvent.midiNote, deps.instrument),
      lane,
      key: noteCounter.value
    }
    deps.onPress(lane)
  }

  const listenToInputs = (access: MIDIAccess): void => {
    // Reassigned on each call so devices plugged in later are picked up as well.
    access.inputs.forEach((input) => {
      input.onmidimessage = handleMessage
    })
  }

  const connect = async (): Promise<void> => {
    if (typeof navigator.requestMIDIAccess !== 'function') {
      status.value = 'unsupported'
      return
    }
    midiAccess = await navigator.requestMIDIAccess().catch(() => null)
    if (midiAccess === null) {
      status.value = 'denied'
      return
    }
    listenToInputs(midiAccess)
    midiAccess.onstatechange = () => midiAccess && listenToInputs(midiAccess)
    status.value = 'connected'
  }

  onUnmounted(() => {
    midiAccess?.inputs.forEach((input) => {
      input.onmidimessage = null
    })
    if (midiAccess) midiAccess.onstatechange = null
  })

  return { status, lastPlayedNote, connect }
}
