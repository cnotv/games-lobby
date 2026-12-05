import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { midiNoteToFreq } from '@webgamekit/audio'
import { buildSongNotes, readMutedSounds, arrangeChart, readLaneLabels } from './useRhythmGame'
import type { GameDeps } from './useRhythmGame'

const chart = [
  { lane: 0 as const, midiNote: 60, time: 1000 },
  { lane: 1 as const, midiNote: 64, time: 2000 }
]

const makeDeps = (overrides: Partial<GameDeps> = {}): GameDeps => ({
  canvas: ref(null),
  song: 'custom',
  difficulty: 'hard',
  holdNotes: true,
  learningMode: false,
  instrument: 'bass',
  playInstrument: 'bass',
  startAt: 0,
  customNotes: chart,
  isOwnBassHeard: false,
  onScoreUpdate: () => undefined,
  onSongEnd: () => undefined,
  ...overrides
})

describe('Learning mode', () => {
  it('schedules the chart tones, which the round pause now holds with everything else', () => {
    // Arrange
    const deps = makeDeps({ learningMode: true, customStrudelCode: 's("bd")' })

    // Act
    const song = buildSongNotes(chart, deps, 1)

    // Assert
    expect(song.scheduled).toHaveLength(chart.length)
    expect(song.chart).toHaveLength(chart.length)
  })
})

describe('buildSongNotes', () => {
  it('leaves the chart tones to a player whose bass is heard', () => {
    // Arrange
    const deps = makeDeps({ customStrudelCode: 's("bd")', isOwnBassHeard: true })

    // Act
    const song = buildSongNotes(chart, deps, 1)

    // Assert
    expect(song.scheduled).toHaveLength(0)
    expect(song.chart).toHaveLength(chart.length)
  })

  it('lets a note land on the piano without a sound', () => {
    const deps = makeDeps({ playInstrument: 'piano', isPianoView: true })

    const song = buildSongNotes(chart, deps, 1)

    expect(song.scheduled).toHaveLength(0)
    expect(song.chart).toHaveLength(chart.length)
  })

  it('leaves out the chart tones of a muted channel', () => {
    // Arrange
    const deps = makeDeps({ customStrudelCode: 's("bd")', isStrudelTrackMuted: true })

    // Act
    const song = buildSongNotes(chart, deps, 1)

    // Assert
    expect(song.scheduled).toHaveLength(0)
  })

  it.each([
    { isMuted: false, heard: false, expected: [] },
    { isMuted: true, heard: false, expected: ['gm_bass'] },
    { isMuted: false, heard: true, expected: ['gm_bass'] }
  ])('mutes the charted track: muted $isMuted, bass heard $heard', (row) => {
    const deps = makeDeps({
      customStrudelTrack: 'gm_bass',
      isStrudelTrackMuted: row.isMuted,
      isOwnBassHeard: row.heard
    })

    expect(readMutedSounds(deps)).toEqual(row.expected)
  })

  it('turns holds into taps when hold notes are off', () => {
    const holdChart = [{ lane: 0 as const, midiNote: 60, time: 1000, durationMs: 900 }]

    const on = buildSongNotes(holdChart, makeDeps({ holdNotes: true }), 1)
    const off = buildSongNotes(holdChart, makeDeps({ holdNotes: false }), 1)

    expect(on.chart[0].durationMs).toBe(900)
    expect(off.chart[0].durationMs).toBeUndefined()
  })

  it('plays the chart through the picked instrument for a live Strudel song', () => {
    // Arrange
    const deps = makeDeps({ customStrudelCode: 's("bd")' })

    // Act
    const song = buildSongNotes(chart, deps, 1)

    // Assert
    expect(song.scheduled).toHaveLength(chart.length)
    expect(song.scheduled.map((note) => note.time)).toEqual([1000, 2000])
  })

  it('keeps the backing beside the played notes', () => {
    // Arrange
    const deps = makeDeps({ backgroundNotes: [{ time: 500, freq: 110, duration: 100 }] })

    // Act
    const song = buildSongNotes(chart, deps, 1)

    // Assert
    expect(song.scheduled).toHaveLength(chart.length + 1)
  })

  it('slows the chart and the notes to the round tempo', () => {
    // Arrange
    const deps = makeDeps()

    // Act
    const song = buildSongNotes(chart, deps, 0.5)

    // Assert
    expect(song.chart.map((note) => note.time)).toEqual([2000, 4000])
    expect(song.scheduled.map((note) => note.time)).toEqual([2000, 4000])
  })

  it('keeps a live Strudel song in tune by slowing its notes without dropping their pitch', () => {
    // Arrange
    const deps = makeDeps({ customStrudelCode: 's("bd")' })

    // Act
    const song = buildSongNotes(chart, deps, 0.5)

    // Assert
    expect(song.scheduled.map((note) => note.time)).toEqual([2000, 4000])
    expect(song.scheduled.map((note) => note.freq)).toEqual([
      midiNoteToFreq(60) * 0.5,
      midiNoteToFreq(64) * 0.5
    ])
  })

  it("drops a recorded song's notes in pitch as a slow record would", () => {
    // Arrange
    const deps = makeDeps()

    // Act
    const song = buildSongNotes(chart, deps, 0.5)

    // Assert
    expect(song.scheduled.map((note) => note.freq)).toEqual([
      midiNoteToFreq(60) * 0.5 * 0.5,
      midiNoteToFreq(64) * 0.5 * 0.5
    ])
  })
})

describe('lane letters', () => {
  // The picked instrument alone names the lanes, whatever the song's channel is.
  it.each(
    (['piano', 'bass', 'guitar'] as const).flatMap((instrument) => [
      { instrument, playInstrument: 'keys' as const, expected: ['D', 'F', 'J', 'K'] },
      { instrument, playInstrument: 'bass' as const, expected: ['E', 'A', 'D', 'G'] },
      { instrument, playInstrument: 'guitar' as const, expected: ['E', 'A', 'D', 'G', 'B', 'e'] }
    ])
  )('labels a $instrument channel played on $playInstrument', ({ expected, ...overrides }) => {
    expect(readLaneLabels(makeDeps(overrides))).toEqual(expected)
  })

  it('leaves the lanes blank where letters are hidden', () => {
    expect(readLaneLabels(makeDeps({ areLettersHidden: true }))).toEqual(['', '', '', ''])
  })

  it('puts no fret numbers on a bass channel played on keys', () => {
    const arranged = arrangeChart(chart, makeDeps({ playInstrument: 'keys' }))

    expect(arranged).toEqual(chart)
  })

  it('puts fret numbers on bass notes only while letters show', () => {
    const shown = arrangeChart(chart, makeDeps())
    const hidden = arrangeChart(chart, makeDeps({ areLettersHidden: true }))

    expect(shown.every((note) => note.fret !== undefined)).toBe(true)
    expect(hidden.every((note) => note.fret === undefined)).toBe(true)
    expect(hidden.map((note) => note.lane)).toEqual(shown.map((note) => note.lane))
  })
})
