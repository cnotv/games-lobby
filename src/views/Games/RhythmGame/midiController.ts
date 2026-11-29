import { INSTRUMENT_NOTE_MAP, LANES, type RgInstrument, type RgLane } from './config'

const SEMITONES_PER_OCTAVE = 12
const SEMITONES_PER_LANE = SEMITONES_PER_OCTAVE / LANES
const NOTE_ON_STATUS = 0x90
const NOTE_OFF_STATUS = 0x80
const STATUS_TYPE_MASK = 0xf0

export type MidiNoteEvent = { kind: 'on' | 'off'; midiNote: number }

/**
 * The lane a played MIDI note presses for an instrument.
 * @param midiNote - The note number the controller sent
 * @param instrument - The instrument the player picked, which sets the pitch class lane one starts on
 * @returns The lane
 */
export const mapMidiNoteToLane = (midiNote: number, instrument: RgInstrument): RgLane => {
  const pitchClass = midiNote % SEMITONES_PER_OCTAVE
  const offset =
    (pitchClass - INSTRUMENT_NOTE_MAP[instrument].rootPitchClass + SEMITONES_PER_OCTAVE) %
    SEMITONES_PER_OCTAVE
  return Math.floor(offset / SEMITONES_PER_LANE) as RgLane
}

/**
 * The name of a played note as the instrument's players write it, with the octave where middle
 * C is C4.
 * @param midiNote - The note number the controller sent
 * @param instrument - The instrument the player picked
 * @returns For example `Eb2`
 */
export const formatMidiNoteName = (midiNote: number, instrument: RgInstrument): string => {
  const noteName = INSTRUMENT_NOTE_MAP[instrument].noteNames[midiNote % SEMITONES_PER_OCTAVE]
  return `${noteName}${Math.floor(midiNote / SEMITONES_PER_OCTAVE) - 1}`
}

/**
 * Reads a raw MIDI message as a note press or release.
 * @param data - The message bytes: status, note, velocity
 * @returns The event, or null for anything that is not a note (a note-on with no velocity is a release)
 */
export const parseMidiNoteMessage = (data: Uint8Array | null): MidiNoteEvent | null => {
  if (data === null || data.length < 2) return null
  const statusType = data[0] & STATUS_TYPE_MASK
  const velocity = data[2] ?? 0
  if (statusType === NOTE_ON_STATUS) {
    return { kind: velocity > 0 ? 'on' : 'off', midiNote: data[1] }
  }
  if (statusType === NOTE_OFF_STATUS) return { kind: 'off', midiNote: data[1] }
  return null
}
