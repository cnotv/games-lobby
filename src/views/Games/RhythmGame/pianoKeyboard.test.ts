import { describe, expect, it } from 'vitest'
import {
  assignPianoKeys,
  buildPianoKeys,
  findPianoKeyAt,
  findShownKey,
  getPianoRange
} from './pianoKeyboard'

describe('piano keyboard', () => {
  it.each([
    ['one note, widened to two octaves', [64], { lowest: 60, highest: 83 }],
    ['a wide song, in whole octaves', [38, 62, 77], { lowest: 36, highest: 83 }],
    ['an empty chart, around middle C', [], { lowest: 60, highest: 83 }]
  ])('spans %s', (_, midiNotes, expected) => {
    expect(getPianoRange(midiNotes)).toEqual(expected)
  })

  it('lays white keys side by side and black keys narrower over their joints', () => {
    // Act
    const keys = buildPianoKeys({ lowest: 60, highest: 71 }, 700)
    const [c, cSharp, d] = keys

    // Assert
    expect(keys).toHaveLength(12)
    expect(c).toEqual({ midi: 60, isBlack: false, x: 0, width: 100 })
    expect(d.x).toBe(100)
    expect(cSharp.isBlack).toBe(true)
    expect(cSharp.width).toBeLessThan(c.width)
    expect(cSharp.x + cSharp.width / 2).toBe(100)
  })

  it.each([
    ['a black key where one lies', 100, true, 61],
    ['the white key under the black keys', 100, false, 62],
    ['the white key between black keys', 50, true, 60],
    ['nothing past the keyboard', 900, false, undefined]
  ])('finds %s', (_, x, isInBlackZone, expected) => {
    const keys = buildPianoKeys({ lowest: 60, highest: 71 }, 700)

    expect(findPianoKeyAt(keys, x, isInBlackZone)?.midi).toBe(expected)
  })

  it.each([
    ['a key on the keyboard', 64, 64],
    ['a lower octave', 40, 64],
    ['a higher octave', 100, 76]
  ])('shows %s on the keyboard', (_, playedMidi, expected) => {
    expect(findShownKey({ lowest: 60, highest: 83 }, playedMidi)).toBe(expected)
  })

  it('gives each chart note the lane of its note name, whatever its octave', () => {
    const notes = [
      { lane: 0 as const, midiNote: 61, time: 0 },
      { lane: 3 as const, midiNote: 83, time: 1 }
    ]

    expect(assignPianoKeys(notes).map((note) => note.lane)).toEqual([1, 11])
  })
})
