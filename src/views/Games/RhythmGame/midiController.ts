import {
  BASS_FRET_COUNT,
  BASS_OPEN_STRING_MIDI,
  formatFretPosition,
  guessStringPosition,
  type FretPosition,
  type StringModel
} from '@webgamekit/bass-midi'
import { INSTRUMENT_NOTE_MAP, LANES, type RgInstrument, type RgLane } from './config'

const SEMITONES_PER_OCTAVE = 12
const SEMITONES_PER_LANE = SEMITONES_PER_OCTAVE / LANES

const LOWEST_BASS_NOTE = BASS_OPEN_STRING_MIDI[0]
const HIGHEST_BASS_NOTE = BASS_OPEN_STRING_MIDI[BASS_OPEN_STRING_MIDI.length - 1] + BASS_FRET_COUNT

/**
 * Brings a note an octave at a time into what a four string bass can play, so a chart note below
 * the open E string is still playable.
 * @param midiNote - The note number
 * @returns The same note in the bass's range
 */
export const foldIntoBassRange = (midiNote: number): number =>
  midiNote < LOWEST_BASS_NOTE
    ? foldIntoBassRange(midiNote + SEMITONES_PER_OCTAVE)
    : midiNote > HIGHEST_BASS_NOTE
      ? foldIntoBassRange(midiNote - SEMITONES_PER_OCTAVE)
      : midiNote

/**
 * Where a bass note is played: the highest string that is not above it, so the hand stays near
 * the nut. The same note always lands on the same string, whichever string was really plucked,
 * because pitch cannot tell them apart.
 * @param midiNote - The note number
 * @returns The string, counted from the low E at 0, and the fret
 */
export const bassPositionForNote = (midiNote: number): FretPosition => {
  const note = foldIntoBassRange(midiNote)
  const stringIndex = BASS_OPEN_STRING_MIDI.findLastIndex((openNote) => openNote <= note)
  return { stringIndex, fret: note - BASS_OPEN_STRING_MIDI[stringIndex] }
}

/**
 * The lane a played MIDI note presses for an instrument. A bass has a lane per string.
 * @param midiNote - The note number the controller sent
 * @param instrument - The instrument the player picked, which sets the pitch class lane one starts on
 * @returns The lane
 */
export const mapMidiNoteToLane = (midiNote: number, instrument: RgInstrument): RgLane => {
  if (instrument === 'bass') return bassPositionForNote(midiNote).stringIndex as RgLane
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
 * What the game shows when a note is played: its name for the instrument and, for a bass, the
 * string and fret the chart plays it at.
 * @param midiNote - The note number the bass or controller sent
 * @param instrument - The instrument the player picked
 * @returns For example `A1 · E5` for a bass, or `C4` for a piano
 */
export const formatPlayedNote = (midiNote: number, instrument: RgInstrument): string => {
  if (instrument !== 'bass') return formatMidiNoteName(midiNote, instrument)
  const note = foldIntoBassRange(midiNote)
  return `${formatMidiNoteName(note, instrument)} · ${formatFretPosition(bassPositionForNote(note))}`
}

/**
 * What the game shows once a played bass note has been listened to for a moment: its name and the
 * string and fret the calibration says it was plucked on, which may differ from where the chart
 * puts it.
 * @param midiNote - The note number the bass sent
 * @param inharmonicity - How stiff the string rang, measured shortly after the pluck; 0 when unclear
 * @param model - The calibrated string curves
 * @returns For example `A2 · E17`, or just the name when no string reaches the note
 */
export const formatGuessedNote = (
  midiNote: number,
  inharmonicity: number,
  model: StringModel
): string => {
  const noteName = formatMidiNoteName(midiNote, 'bass')
  const guess = guessStringPosition(midiNote, inharmonicity, model)
  return guess === null ? noteName : `${noteName} · ${formatFretPosition(guess.position)}`
}
