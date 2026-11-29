import { describe, expect, it } from 'vitest'
import { formatMidiNoteName, mapMidiNoteToLane, parseMidiNoteMessage } from './midiController'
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

describe('parseMidiNoteMessage', () => {
  it.each<[number[] | null, ReturnType<typeof parseMidiNoteMessage>]>([
    [[0x90, 40, 100], { kind: 'on', midiNote: 40 }],
    [[0x93, 40, 100], { kind: 'on', midiNote: 40 }],
    [[0x90, 40, 0], { kind: 'off', midiNote: 40 }],
    [[0x80, 40, 64], { kind: 'off', midiNote: 40 }],
    [[0xb0, 1, 64], null],
    [[0x90], null],
    [null, null]
  ])('reads %j', (bytes, expected) => {
    const data = bytes === null ? null : Uint8Array.from(bytes)

    const event = parseMidiNoteMessage(data)

    expect(event).toEqual(expected)
  })
})
