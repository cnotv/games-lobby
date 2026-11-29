import { describe, expect, it } from 'vitest'
import { formatMidiNoteName, formatPlayedNote, mapMidiNoteToLane } from './midiController'
import type { RgInstrument, RgLane } from './config'

describe('mapMidiNoteToLane', () => {
  it.each<[RgInstrument, number, RgLane]>([
    ['bass', 28, 0],
    ['bass', 30, 0],
    ['bass', 31, 1],
    ['bass', 34, 2],
    ['bass', 36, 2],
    ['bass', 37, 3],
    ['bass', 40, 0],
    ['bass', 27, 3],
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
    ['bass', 33, 'A1 · E5'],
    ['bass', 18, 'Gb0'],
    ['guitar', 40, 'E2'],
    ['piano', 60, 'C4']
  ])('%s note %i reads %s', (instrument, midiNote, expectedLabel) => {
    const label = formatPlayedNote(midiNote, instrument)

    expect(label).toBe(expectedLabel)
  })
})
