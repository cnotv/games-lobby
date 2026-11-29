import { formatFretPosition, lowestStringPosition } from '@webgamekit/bass-midi'
import { INSTRUMENT_NOTE_MAP, LANES, type RgInstrument, type RgLane } from './config'

const SEMITONES_PER_OCTAVE = 12
const SEMITONES_PER_LANE = SEMITONES_PER_OCTAVE / LANES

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
 * What the game shows when a note is played: its name for the instrument and, for a bass, where
 * the hand is on the neck. Pitch alone cannot say which string was plucked, so the position is
 * the one on the lowest string that reaches the note.
 * @param midiNote - The note number the bass or controller sent
 * @param instrument - The instrument the player picked
 * @returns For example `A1 · E5` for a bass, or `C4` for a piano
 */
export const formatPlayedNote = (midiNote: number, instrument: RgInstrument): string => {
  const noteName = formatMidiNoteName(midiNote, instrument)
  const position = instrument === 'bass' ? lowestStringPosition(midiNote) : null
  return position === null ? noteName : `${noteName} · ${formatFretPosition(position)}`
}
