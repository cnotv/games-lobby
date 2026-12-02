import { describe, expect, it, vi } from 'vitest'

const liveSong = vi.hoisted(() => ({
  position: { cycle: 2, cyclesPerSecond: 1 },
  calls: [] as string[],
  options: undefined as unknown
}))

vi.mock('@webgamekit/audio', () => ({
  createNoteScheduler: () => ({ currentMs: 0, start: () => undefined, stop: () => undefined })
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
