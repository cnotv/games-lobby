import {
  PIANO_BLACK_KEY_WIDTH_RATIO,
  PIANO_BLACK_PITCH_CLASSES,
  PIANO_DEFAULT_LOWEST_MIDI,
  PIANO_MIN_OCTAVES,
  PIANO_NOTE_NAME_COUNT,
  type RgLane,
  type RhythmNote
} from './config'
import type { PianoKey, PianoRange } from './types'

const isBlackKey = (midi: number): boolean =>
  PIANO_BLACK_PITCH_CLASSES.includes(midi % PIANO_NOTE_NAME_COUNT)

const findOctaveStart = (midi: number): number => midi - (midi % PIANO_NOTE_NAME_COUNT)

/**
 * The keys a song needs, from the C under its lowest note to the B over its highest.
 * @param midiNotes - The chart's pitches
 * @returns The lowest and highest key of the keyboard
 */
export const getPianoRange = (midiNotes: number[]): PianoRange => {
  const lowest = findOctaveStart(
    midiNotes.length > 0 ? Math.min(...midiNotes) : PIANO_DEFAULT_LOWEST_MIDI
  )
  const highestNote = midiNotes.length > 0 ? Math.max(...midiNotes) : lowest
  const highest = Math.max(
    findOctaveStart(highestNote) + PIANO_NOTE_NAME_COUNT - 1,
    lowest + PIANO_MIN_OCTAVES * PIANO_NOTE_NAME_COUNT - 1
  )
  return { lowest, highest }
}

/**
 * Where each key of a keyboard sits: white keys side by side, black keys over their joints.
 * @param range - The keyboard's lowest and highest key
 * @param width - The width to fill in pixels
 * @returns The keys from low to high
 */
export const buildPianoKeys = ({ lowest, highest }: PianoRange, width: number): PianoKey[] => {
  const midiNotes = Array.from({ length: highest - lowest + 1 }, (_, index) => lowest + index)
  const whiteWidth = width / midiNotes.filter((midi) => !isBlackKey(midi)).length
  return midiNotes.map((midi) => {
    const whiteKeysBelow = midiNotes.filter((other) => other < midi && !isBlackKey(other)).length
    if (!isBlackKey(midi))
      return { midi, isBlack: false, x: whiteKeysBelow * whiteWidth, width: whiteWidth }
    const blackWidth = whiteWidth * PIANO_BLACK_KEY_WIDTH_RATIO
    return {
      midi,
      isBlack: true,
      x: whiteKeysBelow * whiteWidth - blackWidth / 2,
      width: blackWidth
    }
  })
}

/**
 * The key under a point.
 * @param keys - The keyboard
 * @param x - Distance from the keyboard's left edge
 * @param isInBlackZone - Whether the point is as high as the black keys reach
 * @returns The key, or undefined past the keyboard
 */
export const findPianoKeyAt = (
  keys: PianoKey[],
  x: number,
  isInBlackZone: boolean
): PianoKey | undefined => {
  const isUnder = (key: PianoKey): boolean => x >= key.x && x < key.x + key.width
  const blackKey = isInBlackZone ? keys.find((key) => key.isBlack && isUnder(key)) : undefined
  return blackKey ?? keys.find((key) => !key.isBlack && isUnder(key))
}

/**
 * The key that stands for a played note: itself, or the same note name in the nearest octave the
 * keyboard has, since a controller may sit octaves away from the song.
 * @param range - The keyboard's lowest and highest key
 * @param midi - The played note
 * @returns A note on the keyboard
 */
export const findShownKey = (range: PianoRange, midi: number): number =>
  midi < range.lowest
    ? findShownKey(range, midi + PIANO_NOTE_NAME_COUNT)
    : midi > range.highest
      ? findShownKey(range, midi - PIANO_NOTE_NAME_COUNT)
      : midi

/**
 * The lane a key presses on the piano keyboard: its note name, so any octave plays a note.
 * @param midi - The key's note
 * @returns The lane
 */
export const getPianoLane = (midi: number): RgLane => (midi % PIANO_NOTE_NAME_COUNT) as RgLane

/**
 * Turns a chart into a piano chart.
 * @param notes - The chart, with lanes from its pitch range
 * @returns The same notes in the lanes of their note names
 */
export const assignPianoKeys = (notes: RhythmNote[]): RhythmNote[] =>
  notes.map((note) => ({ ...note, lane: getPianoLane(note.midiNote) }))
