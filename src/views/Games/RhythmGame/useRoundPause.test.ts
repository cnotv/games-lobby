import { describe, expect, it, vi } from 'vitest'
import { useRoundPause } from './useRoundPause'

const setup = () => {
  const audio = { pauseRound: vi.fn(), resumeRound: vi.fn(async () => undefined) }
  return { audio, pause: useRoundPause(audio, () => []) }
}

describe('useRoundPause', () => {
  it('holds the round for a waiting note until the note is played', () => {
    // Arrange
    const { audio, pause } = setup()

    // Act
    pause.wait()
    const isWaiting = pause.isWaiting()
    pause.endWait()

    // Assert
    expect(isWaiting).toBe(true)
    expect(audio.pauseRound).toHaveBeenCalledTimes(1)
    expect(audio.resumeRound).toHaveBeenCalledTimes(1)
    expect(pause.isStopped()).toBe(false)
  })

  it('keeps waiting for the note after a pause is lifted', () => {
    // Arrange
    const { audio, pause } = setup()
    pause.wait()

    // Act
    pause.pause()
    const wasStopped = pause.isStopped()
    void pause.resume()

    // Assert
    expect(wasStopped).toBe(true)
    expect(pause.isStopped()).toBe(false)
    expect(pause.isWaiting()).toBe(true)
    expect(audio.resumeRound).not.toHaveBeenCalled()
  })

  it('carries on after a pause with no note waiting', () => {
    // Arrange
    const { audio, pause } = setup()

    // Act
    pause.pause()
    void pause.resume()

    // Assert
    expect(audio.resumeRound).toHaveBeenCalledTimes(1)
  })
})
