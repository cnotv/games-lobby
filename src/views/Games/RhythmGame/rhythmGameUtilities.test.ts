import { describe, it, expect } from 'vitest'
import { midiNoteToFreq } from '@webgamekit/audio'
import {
  buildScheduledNotes,
  evaluateHit,
  getHitScore,
  getComboMultiplier,
  getAccuracy,
  getGrade,
  findHittableNote,
  findExpiredNotes,
  findWaitingNotes,
  findNotesToHoldFor,
  findWaitingNoteInLane,
  assignStrings,
  evaluateRelease,
  findHeldNoteIndex,
  findFinishedHolds,
  stripHoldNotes
} from './rhythmGameUtilities'
import type { RgInstrument, RhythmNote } from './config'

describe('buildScheduledNotes', () => {
  it.each<[RgInstrument, number]>([
    ['piano', 1],
    ['bass', 0.5],
    ['guitar', 1]
  ])('plays the chart note at its own pitch on the %s', (instrument, octaveFactor) => {
    // Arrange
    const chartNote: RhythmNote = { lane: 0, midiNote: 69, time: 1500 }

    // Act
    const [scheduledNote] = buildScheduledNotes([chartNote], instrument)

    // Assert
    expect(scheduledNote.time).toBe(1500)
    expect(scheduledNote.freq).toBeCloseTo(midiNoteToFreq(69) * octaveFactor)
  })
})

describe('evaluateHit', () => {
  it.each([
    [0, 'perfect'],
    [50, 'perfect'],
    [51, 'good'],
    [120, 'good'],
    [121, 'miss'],
    [500, 'miss']
  ])('delta %ims → %s', (delta, expected) => {
    expect(evaluateHit(delta)).toBe(expected)
  })
})

describe('getComboMultiplier', () => {
  it.each([
    [0, 1],
    [9, 1],
    [10, 2],
    [24, 2],
    [25, 4],
    [49, 4],
    [50, 8],
    [100, 8]
  ])('combo %i → ×%i', (combo, mult) => {
    expect(getComboMultiplier(combo)).toBe(mult)
  })
})

describe('getHitScore', () => {
  it('perfect with no combo = 300', () => {
    expect(getHitScore('perfect', 0)).toBe(300)
  })

  it('good with no combo = 100', () => {
    expect(getHitScore('good', 0)).toBe(100)
  })

  it('miss = 0 regardless of combo', () => {
    expect(getHitScore('miss', 100)).toBe(0)
  })

  it('applies combo multiplier', () => {
    expect(getHitScore('perfect', 50)).toBe(300 * 8)
    expect(getHitScore('good', 10)).toBe(100 * 2)
  })
})

describe('getAccuracy', () => {
  it('all perfect = 1.0', () => {
    expect(getAccuracy(10, 0, 0)).toBe(1)
  })

  it('no notes = 1.0', () => {
    expect(getAccuracy(0, 0, 0)).toBe(1)
  })

  it('half perfect half miss ≈ 0.5', () => {
    expect(getAccuracy(5, 0, 5)).toBeCloseTo(0.5)
  })

  it('good counts as 0.5 accuracy', () => {
    expect(getAccuracy(0, 10, 0)).toBeCloseTo(0.5)
  })
})

describe('getGrade', () => {
  it.each([
    [1.0, 'S'],
    [0.97, 'S'],
    [0.96, 'A'],
    [0.9, 'A'],
    [0.89, 'B'],
    [0.75, 'B'],
    [0.74, 'C'],
    [0.5, 'C'],
    [0.49, 'D']
  ])('accuracy %.2f → %s', (accumulator, grade) => {
    expect(getGrade(accumulator)).toBe(grade)
  })
})

describe('findHittableNote', () => {
  const notes: RhythmNote[] = [
    { lane: 0, midiNote: 60, time: 1000 },
    { lane: 1, midiNote: 64, time: 1000 },
    { lane: 0, midiNote: 60, time: 2000 }
  ]

  it('finds the nearest note in the correct lane', () => {
    expect(findHittableNote(notes, 0, 1000)).toBe(0)
  })

  it('ignores different lanes', () => {
    expect(findHittableNote(notes, 2, 1000)).toBe(-1)
  })

  it('ignores already-hit notes', () => {
    const withHit = notes.map((n, i) => (i === 0 ? { ...n, hit: 'perfect' as const } : n))
    expect(findHittableNote(withHit, 0, 1000)).toBe(-1)
  })

  it('returns -1 when outside hit window', () => {
    expect(findHittableNote(notes, 0, 500)).toBe(-1)
  })

  it('picks the closer of two valid notes', () => {
    const two: RhythmNote[] = [
      { lane: 0, midiNote: 60, time: 900 },
      { lane: 0, midiNote: 60, time: 1050 }
    ]
    expect(findHittableNote(two, 0, 1000)).toBe(1)
  })
})

describe('findExpiredNotes', () => {
  const notes: RhythmNote[] = [
    { lane: 0, midiNote: 60, time: 500 },
    { lane: 1, midiNote: 64, time: 1000, hit: 'perfect' },
    { lane: 2, midiNote: 67, time: 1500 }
  ]

  it('returns indices of notes past the miss deadline', () => {
    expect(findExpiredNotes(notes, 800)).toEqual([0])
  })

  it('skips already-resolved notes', () => {
    expect(findExpiredNotes(notes, 1200)).toEqual([0])
  })

  it('returns empty when no notes expired', () => {
    expect(findExpiredNotes(notes, 600)).toEqual([])
  })
})

describe('hold notes', () => {
  const holdNote: RhythmNote = { lane: 1, midiNote: 64, time: 1000, durationMs: 1000 }

  it.each([
    [1000, 'broken'],
    [1879, 'broken'],
    [1880, 'complete'],
    [2300, 'complete']
  ])('a release at %i ms of a hold ending at 2000 ms is %s', (releaseMs, expected) => {
    expect(evaluateRelease(holdNote, releaseMs)).toBe(expected)
  })

  it('finds the note being held in a lane', () => {
    const notes: RhythmNote[] = [
      { lane: 1, midiNote: 60, time: 100 },
      { ...holdNote, hit: 'perfect', holding: true }
    ]

    expect(findHeldNoteIndex(notes, 1)).toBe(1)
    expect(findHeldNoteIndex(notes, 2)).toBe(-1)
  })

  it('finishes a hold once the song reaches its end', () => {
    const notes: RhythmNote[] = [{ ...holdNote, hit: 'good', holding: true }]

    expect(findFinishedHolds(notes, 1999)).toEqual([])
    expect(findFinishedHolds(notes, 2000)).toEqual([0])
  })

  it('does not expire a note whose hold has started', () => {
    const notes: RhythmNote[] = [{ ...holdNote, hit: 'perfect', holding: true }]

    expect(findExpiredNotes(notes, 5000)).toEqual([])
  })

  it('turns holds back into taps', () => {
    expect(stripHoldNotes([holdNote])).toEqual([{ lane: 1, midiNote: 64, time: 1000 }])
  })
})

describe('findNotesToHoldFor', () => {
  it.each([
    { currentMs: 1000, expected: [] },
    { currentMs: 1119, expected: [] },
    { currentMs: 1120, expected: [0] }
  ])('lets a note run its grace before the round stops: $currentMs ms', (row) => {
    const notes = [{ lane: 0 as const, midiNote: 60, time: 1000 }]

    expect(findNotesToHoldFor(notes, row.currentMs)).toEqual(row.expected)
  })
})

describe('findWaitingNotes', () => {
  const notes: RhythmNote[] = [
    { lane: 0, midiNote: 40, time: 1000 },
    { lane: 1, midiNote: 43, time: 1000 },
    { lane: 2, midiNote: 45, time: 2000 }
  ]

  it('lists the notes that have reached the hit zone and are not yet played', () => {
    expect(findWaitingNotes(notes, 1000)).toEqual([0, 1])
  })

  it('leaves out notes still on their way and notes already played', () => {
    // Arrange
    const played = notes.map((note, i) => (i === 0 ? { ...note, hit: 'perfect' as const } : note))

    // Act
    const waiting = findWaitingNotes(played, 500)

    // Assert
    expect(waiting).toEqual([])
    expect(findWaitingNotes(played, 1500)).toEqual([1])
  })
})

describe('findWaitingNoteInLane', () => {
  it('finds a waiting note however long ago it reached the zone', () => {
    const notes: RhythmNote[] = [{ lane: 2, midiNote: 45, time: 1000 }]

    expect(findWaitingNoteInLane(notes, 2, 5000)).toBe(0)
    expect(findWaitingNoteInLane(notes, 1, 5000)).toBe(-1)
  })
})

describe('assignStrings', () => {
  it('puts each note on its string and gives it the fret, keeping its time', () => {
    // Arrange
    const notes: RhythmNote[] = [
      { lane: 0, midiNote: 40, time: 500 },
      { lane: 0, midiNote: 45, time: 1000, durationMs: 600 }
    ]

    // Act
    const strings = assignStrings(notes)

    // Assert
    expect(strings.map((note) => [note.lane, note.fret, note.time])).toEqual([
      [2, 2, 500],
      [3, 2, 1000]
    ])
    expect(strings[1].durationMs).toBe(600)
  })
})

describe('playing the falling note exactly', () => {
  const notes: RhythmNote[] = [{ lane: 3, midiNote: 45, time: 1000 }]

  it('hits a note only when the played pitch is its pitch, not just its string', () => {
    expect(findHittableNote(notes, 3, 1000, 45)).toBe(0)
    expect(findHittableNote(notes, 3, 1000, 57)).toBe(-1)
  })

  it('ignores the pitch when the lane came from a key or a touch', () => {
    expect(findHittableNote(notes, 3, 1000)).toBe(0)
  })

  it('finds a waiting note only for its own pitch', () => {
    expect(findWaitingNoteInLane(notes, 3, 5000, 45)).toBe(0)
    expect(findWaitingNoteInLane(notes, 3, 5000, 46)).toBe(-1)
  })
})

describe('guitar chart', () => {
  it('puts each note on one of six strings', () => {
    const notes = [{ lane: 0 as const, midiNote: 64, time: 0 }]

    const [note] = assignStrings(notes, 'guitar')

    expect(note).toMatchObject({ lane: 5, fret: 0 })
  })

  it.each([
    { playedMidi: 76, index: 0 },
    { playedMidi: 64, index: -1 }
  ])('matches a high guitar note only in its own octave ($playedMidi)', ({ playedMidi, index }) => {
    const notes = [{ lane: 5 as const, fret: 12, midiNote: 76, time: 0 }]

    const found = findHittableNote(notes, 5, 0, playedMidi, 'guitar')

    expect(found).toBe(index)
  })
})

describe('one note at a time on strings', () => {
  it.each(['bass', 'guitar'] as const)('keeps only the lowest note of a %s chord', (instrument) => {
    const notes = [
      { lane: 0 as const, midiNote: 50, time: 1000 },
      { lane: 0 as const, midiNote: 43, time: 1010 },
      { lane: 0 as const, midiNote: 45, time: 1500 }
    ]

    const strings = assignStrings(notes, instrument)

    expect(strings.map(({ midiNote }) => midiNote)).toEqual([43, 45])
  })
})
