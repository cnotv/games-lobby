import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { midiNoteToFreq } from '@webgamekit/audio'
import { buildSongNotes, readMutedSounds, isLearningRound } from './useRhythmGame'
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
  startAt: 0,
  customNotes: chart,
  isOwnBassHeard: false,
  onScoreUpdate: () => undefined,
  onSongEnd: () => undefined,
  ...overrides
})

describe('Learning mode', () => {
  it('holds only a live Strudel song, since a recording cannot be paused', () => {
    expect(isLearningRound(makeDeps({ learningMode: true, customStrudelCode: 's("bd")' }))).toBe(
      true
    )
    expect(isLearningRound(makeDeps({ learningMode: true }))).toBe(false)
    expect(isLearningRound(makeDeps({ customStrudelCode: 's("bd")' }))).toBe(false)
  })

  it('leaves the chart tones to the held song instead of scheduling them', () => {
    // Arrange
    const deps = makeDeps({ learningMode: true, customStrudelCode: 's("bd")' })

    // Act
    const song = buildSongNotes(chart, deps, 1)

    // Assert
    expect(song.scheduled).toHaveLength(0)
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

  it('leaves out the chart tones of a muted channel', () => {
    // Arrange
    const deps = makeDeps({
      customStrudelCode: 's("bd")',
      customStrudelTrack: 'gm_epiano1',
      customStrudelMutedTracks: ['gm_epiano1']
    })

    // Act
    const song = buildSongNotes(chart, deps, 1)

    // Assert
    expect(song.scheduled).toHaveLength(0)
  })

  it.each([
    { muted: ['gm_epiano1'], heard: false, expected: ['gm_epiano1'] },
    { muted: ['gm_epiano1'], heard: true, expected: ['gm_epiano1', 'gm_bass'] },
    { muted: ['gm_bass'], heard: true, expected: ['gm_bass'] }
  ])('mutes $muted, own bass heard $heard', ({ muted, heard, expected }) => {
    const deps = makeDeps({
      customStrudelTrack: 'gm_bass',
      customStrudelMutedTracks: muted,
      isOwnBassHeard: heard
    })

    expect(readMutedSounds(deps)).toEqual(expected)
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
