import { describe, expect, it } from 'vitest'
import {
  stringPositionForNote,
  formatGuessedNote,
  formatMidiNoteName,
  formatPlayedNote,
  mapMidiNoteToLane
} from './midiController'
import type { RgInstrument, RgLane } from './config'

describe('mapMidiNoteToLane', () => {
  it.each<[RgInstrument, number, RgLane]>([
    ['bass', 28, 0],
    ['bass', 32, 0],
    ['bass', 33, 1],
    ['bass', 38, 2],
    ['bass', 43, 3],
    ['bass', 52, 3],
    ['piano', 60, 0],
    ['piano', 63, 1],
    ['piano', 71, 3]
  ])('%s note %i presses lane %i', (instrument, midiNote, expectedLane) => {
    const lane = mapMidiNoteToLane(midiNote, instrument, instrument === 'bass' ? 'bass' : null)

    expect(lane).toBe(expectedLane)
  })
})

describe('formatMidiNoteName', () => {
  it.each<[RgInstrument, number, string]>([
    ['bass', 28, 'E1'],
    ['bass', 39, 'Eb2'],
    ['guitar', 39, 'D#2'],
    ['piano', 60, 'C4']
  ])('%s note %i is named %s', (instrument, midiNote, expectedName) => {
    const name = formatMidiNoteName(midiNote, instrument)

    expect(name).toBe(expectedName)
  })
})

describe('formatPlayedNote', () => {
  it.each<[RgInstrument, number, string]>([
    ['bass', 28, 'E1 · E0'],
    ['bass', 33, 'A1 · A0'],
    ['bass', 45, 'A2 · G2'],
    ['bass', 18, 'Gb1 · E2'],
    ['guitar', 40, 'E2'],
    ['piano', 60, 'C4']
  ])('%s note %i reads %s', (instrument, midiNote, expectedLabel) => {
    const label = formatPlayedNote(midiNote, instrument, instrument === 'bass' ? 'bass' : null)

    expect(label).toBe(expectedLabel)
  })
})

describe('stringPositionForNote', () => {
  it.each<[number, number, number]>([
    [28, 0, 0],
    [40, 2, 2],
    [45, 3, 2],
    [26, 2, 0],
    [76, 3, 21]
  ])('note %i is played on string %i at fret %i', (midiNote, stringIndex, fret) => {
    expect(stringPositionForNote(midiNote)).toEqual({ stringIndex, fret })
  })
})

describe('formatGuessedNote', () => {
  const model = [0, 1, 2, 3].map(() => ({ openInharmonicity: 1e-4, growthPerFret: 0.1155 }))

  it('shows the string and fret the guess puts the note on', () => {
    // A2 can be played at E17, A12, D7 or G2; a high inharmonicity is the thick low string.
    const label = formatGuessedNote(45, 1e-4 * Math.exp(0.1155 * 17), model)

    expect(label).toBe('A2 · E17')
  })

  it('falls back to the lowest string when the note was too short to measure', () => {
    expect(formatGuessedNote(45, 0, model)).toBe('A2 · E17')
  })
})

describe('guitar strings', () => {
  it.each([
    { midiNote: 40, stringIndex: 0, fret: 0 },
    { midiNote: 59, stringIndex: 4, fret: 0 },
    { midiNote: 76, stringIndex: 5, fret: 12 },
    { midiNote: 28, stringIndex: 0, fret: 0 }
  ])('plays $midiNote on string $stringIndex at fret $fret', ({ midiNote, stringIndex, fret }) => {
    const position = stringPositionForNote(midiNote, 'guitar')

    expect(position).toEqual({ stringIndex, fret })
  })

  it('names a played note with its guitar string and fret', () => {
    const label = formatPlayedNote(64, 'piano', 'guitar')

    expect(label).toBe('E4 · e0')
  })
})
