import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { preloadSongSounds, songFieldLabel } from './strudelPreload'

describe('songFieldLabel', () => {
  it.each([
    { loading: false, sounds: null, label: 'Song' },
    { loading: true, sounds: null, label: 'Song (reading notes)' },
    { loading: true, sounds: { loaded: 3, total: 14 }, label: 'Song (loading sounds 3/14)' }
  ])('reads $label', ({ loading, sounds, label }) => {
    expect(songFieldLabel(loading, sounds)).toBe(label)
  })
})

describe('preloadSongSounds', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it.each([
    { title: 'the sounds are in', preload: () => Promise.resolve(), waitMs: 0 },
    { title: 'loading fails', preload: () => Promise.reject(new Error('offline')), waitMs: 0 },
    { title: 'loading hangs', preload: () => new Promise<void>(() => {}), waitMs: 1000 }
  ])('lets the round start when $title', async ({ preload, waitMs }) => {
    // Arrange
    const done = vi.fn()

    // Act
    void preloadSongSounds(preload, 1000).then(done)
    await vi.advanceTimersByTimeAsync(waitMs)

    // Assert
    expect(done).toHaveBeenCalled()
  })

  it('holds the round while sounds are still coming', async () => {
    const done = vi.fn()

    void preloadSongSounds(() => new Promise<void>(() => {}), 1000).then(done)
    await vi.advanceTimersByTimeAsync(999)

    expect(done).not.toHaveBeenCalled()
  })
})
