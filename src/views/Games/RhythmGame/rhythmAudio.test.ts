import { describe, expect, it, vi } from 'vitest'

const scheduler = vi.hoisted(() => ({
  currentMs: 0,
  starts: [] as { times: number[]; startAt: number }[],
  stops: 0
}))

const liveSong = vi.hoisted(() => ({
  position: { cycle: 2, cyclesPerSecond: 1 },
  calls: [] as string[],
  options: undefined as unknown
}))

vi.mock('@webgamekit/audio', () => ({
  createNoteScheduler: () => ({
    get currentMs() {
      return scheduler.currentMs
    },
    start: (notes: { time: number }[], startAt: number) =>
      scheduler.starts.push({ times: notes.map(({ time }) => time), startAt }),
    stop: () => (scheduler.stops += 1),
    startBacking: async () => undefined
  })
}))
vi.mock('@webgamekit/strudel-editor/helpers', () => ({
  playStrudelSong: async (_code: string, options: unknown) => (
    (liveSong.options = options),
    {
      readPosition: () => liveSong.position,
      stop: async () => undefined,
      pause: () => {
        liveSong.calls.push('pause')
        // Strudel's scheduler reports cycle 0 while it is not running.
        liveSong.position = { cycle: 0, cyclesPerSecond: 1 }
      },
      resume: async () => {
        liveSong.calls.push('resume')
        liveSong.position = { cycle: 2, cyclesPerSecond: 1 }
      }
    }
  )
}))

import { createRhythmAudio } from './rhythmAudio'

describe('createRhythmAudio holding a live song', () => {
  it('keeps the clock where the song was held, then carries on from there', async () => {
    // Arrange
    const audio = createRhythmAudio(1, 's("bd")')
    audio.startSong(Date.now(), async () => null)
    await vi.waitFor(() => expect(audio.readCurrentMs()).toBe(2000))

    // Act
    audio.pauseSong()
    const whileHeld = audio.readCurrentMs()
    await audio.resumeSong()

    // Assert
    expect(whileHeld).toBe(2000)
    expect(audio.isHeld()).toBe(false)
    expect(audio.readCurrentMs()).toBeGreaterThanOrEqual(2000)
    expect(liveSong.calls).toEqual(['pause', 'resume'])
  })

  it('can hold the clock at the note the song stopped for, not where the clock had run on to', async () => {
    // Arrange
    const audio = createRhythmAudio(1, 's("bd")')
    audio.startSong(Date.now(), async () => null)
    await vi.waitFor(() => expect(audio.readCurrentMs()).toBe(2000))

    // Act
    audio.pauseSong(1900)

    // Assert
    expect(audio.readCurrentMs()).toBe(1900)
  })
})

describe('createRhythmAudio playing a live song', () => {
  it('leaves the sounds the player plays themselves unheard', async () => {
    // Arrange
    const audio = createRhythmAudio(1, 's("bd")', ['gm_electric_bass_finger'])

    // Act
    audio.startSong(Date.now(), async () => null)

    // Assert
    await vi.waitFor(() =>
      expect(liveSong.options).toEqual({ mutedSounds: ['gm_electric_bass_finger'] })
    )
    audio.stopSong()
  })
})

describe('createRhythmAudio pausing a round', () => {
  it('stops a recorded round and carries on from the same moment', async () => {
    // Arrange
    const audio = createRhythmAudio(1, null)
    const loadBacking = vi.fn(async () => new ArrayBuffer(1))
    audio.startSong(Date.now(), loadBacking)
    scheduler.currentMs = 1000
    const notes = [500, 2000].map((time) => ({ time, freq: 110, duration: 100 }))

    // Act
    audio.pauseRound()
    scheduler.currentMs = 0
    const whilePaused = audio.readCurrentMs()
    await audio.resumeRound(notes)
    const resumedBy = Date.now()

    // Assert
    expect(whilePaused).toBe(1000)
    expect(scheduler.stops).toBeGreaterThan(0)
    expect(scheduler.starts.at(-1)?.times).toEqual([2000])
    expect(resumedBy - (scheduler.starts.at(-1)?.startAt ?? 0)).toBeGreaterThanOrEqual(1000)
    expect(loadBacking).toHaveBeenCalledTimes(2)
    expect(audio.isPaused()).toBe(false)
  })

  it('pauses and resumes a live song with the round', async () => {
    // Arrange
    liveSong.calls.length = 0
    liveSong.position = { cycle: 2, cyclesPerSecond: 1 }
    const audio = createRhythmAudio(1, 's("bd")')
    audio.startSong(Date.now(), async () => null)
    await vi.waitFor(() => expect(audio.readCurrentMs()).toBe(2000))

    // Act
    audio.pauseRound()
    const whilePaused = audio.readCurrentMs()
    await audio.resumeRound([])

    // Assert
    expect(whilePaused).toBe(2000)
    expect(liveSong.calls).toEqual(['pause', 'resume'])
  })

  it('leaves a song held for a note still held after a pause', async () => {
    // Arrange
    liveSong.calls.length = 0
    liveSong.position = { cycle: 2, cyclesPerSecond: 1 }
    const audio = createRhythmAudio(1, 's("bd")')
    audio.startSong(Date.now(), async () => null)
    await vi.waitFor(() => expect(audio.readCurrentMs()).toBe(2000))
    audio.pauseSong(1900)

    // Act
    audio.pauseRound()
    await audio.resumeRound([])

    // Assert
    expect(audio.isHeld()).toBe(true)
    expect(liveSong.calls).toEqual(['pause'])
  })
})
