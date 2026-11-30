import { describe, expect, it } from 'vitest'
import {
  bassPositionForNote,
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
    const lane = mapMidiNoteToLane(midiNote, instrument)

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
    const label = formatPlayedNote(midiNote, instrument)

    expect(label).toBe(expectedLabel)
  })
})

describe('bassPositionForNote', () => {
  it.each<[number, number, number]>([
    [28, 0, 0],
    [40, 2, 2],
    [45, 3, 2],
    [26, 2, 0],
    [76, 3, 21]
  ])('note %i is played on string %i at fret %i', (midiNote, stringIndex, fret) => {
    expect(bassPositionForNote(midiNote)).toEqual({ stringIndex, fret })
  })
})
