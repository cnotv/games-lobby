import {
  FRET_COUNT,
  INSTRUMENTS,
  formatFretPosition,
  guessStringPosition,
  type FretPosition,
  type Instrument,
  type StringModel
} from '@webgamekit/bass-midi'
import { INSTRUMENT_NOTE_MAP, LANES, type RgInstrument, type RgLane } from './config'

const SEMITONES_PER_OCTAVE = 12
const SEMITONES_PER_LANE = SEMITONES_PER_OCTAVE / LANES

const readOpenStrings = (instrument: Instrument): number[] => INSTRUMENTS[instrument].openStringMidi

const findStringInstrumentFor = (instrument: RgInstrument): Instrument | null =>
  instrument === 'bass' ? 'bass' : null

/**
 * Brings a note an octave at a time into what a string instrument can play, so a chart note below
 * the lowest open string is still playable.
 * @param midiNote - The note number
 * @param instrument - The strings played. Default `bass`
 * @returns The same note in the instrument's range
 */
export const foldIntoStringRange = (midiNote: number, instrument: Instrument = 'bass'): number => {
  const openStrings = readOpenStrings(instrument)
  if (midiNote < openStrings[0])
    return foldIntoStringRange(midiNote + SEMITONES_PER_OCTAVE, instrument)
  return midiNote > openStrings[openStrings.length - 1] + FRET_COUNT
    ? foldIntoStringRange(midiNote - SEMITONES_PER_OCTAVE, instrument)
    : midiNote
}

/**
 * Where a note is played on strings: the highest string that is not above it, so the hand stays
 * near the nut. The same note always lands on the same string, whichever string was really
 * plucked, because pitch cannot tell them apart.
 * @param midiNote - The note number
 * @param instrument - The strings played. Default `bass`
 * @returns The string, counted from the low E at 0, and the fret
 */
export const stringPositionForNote = (
  midiNote: number,
  instrument: Instrument = 'bass'
): FretPosition => {
  const note = foldIntoStringRange(midiNote, instrument)
  const openStrings = readOpenStrings(instrument)
  const stringIndex = openStrings.findLastIndex((openNote) => openNote <= note)
  return { stringIndex, fret: note - openStrings[stringIndex] }
}

/**
 * The lane a played MIDI note presses. A string chart has a lane per string.
 * @param midiNote - The note number the controller sent
 * @param instrument - The song's instrument, which sets the pitch class lane one starts on
 * @param stringInstrument - The strings the chart is laid out on, or null for four pitch lanes
 * @returns The lane
 */
export const mapMidiNoteToLane = (
  midiNote: number,
  instrument: RgInstrument,
  stringInstrument: Instrument | null = findStringInstrumentFor(instrument)
): RgLane => {
  if (stringInstrument !== null)
    return stringPositionForNote(midiNote, stringInstrument).stringIndex as RgLane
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
 * What the game shows when a note is played: its name and, on a string chart, the string and fret
 * the chart plays it at.
 * @param midiNote - The note number the instrument or controller sent
 * @param instrument - The song's instrument
 * @param stringInstrument - The strings the chart is laid out on, or null for none
 * @returns For example `A1 · E5` for a bass, or `C4` for a piano
 */
export const formatPlayedNote = (
  midiNote: number,
  instrument: RgInstrument,
  stringInstrument: Instrument | null = findStringInstrumentFor(instrument)
): string => {
  if (stringInstrument === null) return formatMidiNoteName(midiNote, instrument)
  const note = foldIntoStringRange(midiNote, stringInstrument)
  const position = stringPositionForNote(note, stringInstrument)
  return `${formatMidiNoteName(note, stringInstrument)} · ${formatFretPosition(position, stringInstrument)}`
}

/**
 * What the game shows once a played note has been listened to for a moment: its name and the
 * string and fret the calibration says it was plucked on, which may differ from where the chart
 * puts it.
 * @param midiNote - The note number the instrument sent
 * @param inharmonicity - How stiff the string rang, measured shortly after the pluck; 0 when unclear
 * @param model - The calibrated string curves
 * @param instrument - The strings played. Default `bass`
 * @returns For example `A2 · E17`, or just the name when no string reaches the note
 */
export const formatGuessedNote = (
  midiNote: number,
  inharmonicity: number,
  model: StringModel,
  instrument: Instrument = 'bass'
): string => {
  const noteName = formatMidiNoteName(midiNote, instrument)
  const guess = guessStringPosition(midiNote, inharmonicity, model, instrument)
  return guess === null
    ? noteName
    : `${noteName} · ${formatFretPosition(guess.position, instrument)}`
}
