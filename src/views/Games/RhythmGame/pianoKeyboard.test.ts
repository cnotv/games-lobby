import { describe, expect, it } from 'vitest'
import {
  assignPianoKeys,
  buildPianoKeys,
  findShownKey,
  getPianoRange,
  readKeyTints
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

  it('tints held keys and verdicts, the verdict first', () => {
    const range = { lowest: 60, highest: 83 }
    const flashes = [
      { alpha: 1, result: 'miss' as const, midi: 62 },
      { alpha: 1, result: 'good' as const, midi: 64 },
      { alpha: 0, result: 'good' as const, midi: 65 }
    ]

    expect(readKeyTints(range, new Set([43, 62]), flashes)).toEqual({
      // 43 sits under the keyboard, so its note name two octaves up stands for it.
      67: 'held',
      62: 'miss',
      64: 'hit'
    })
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
