import { beforeEach, describe, expect, it } from 'vitest'
import { isBassHeard, raiseBassMonitor, readRhythmBassPlayback } from './rhythmBassPlayback'

describe('the bass heard in a round', () => {
  beforeEach(() => localStorage.clear())

  it.each([
    { useBass: false, stored: null, expected: { monitorVolume: 0, synthVolume: 0 }, heard: false },
    { useBass: true, stored: null, expected: { monitorVolume: 0, synthVolume: 1 }, heard: true },
    {
      useBass: true,
      stored: ['0', '0'],
      expected: { monitorVolume: 0, synthVolume: 0 },
      heard: false
    },
    {
      useBass: true,
      stored: ['50', '0'],
      expected: { monitorVolume: 15, synthVolume: 0 },
      heard: true
    }
  ])('reads what the lobby set: $useBass, $stored', ({ useBass, stored, expected, heard }) => {
    // Arrange
    if (stored) {
      localStorage.setItem('strudel-editor-bass-monitor-volume', stored[0])
      localStorage.setItem('strudel-editor-bass-synth-volume', stored[1])
    }

    // Act
    const playback = readRhythmBassPlayback(useBass)

    // Assert
    expect(playback).toEqual(expected)
    expect(isBassHeard(playback)).toBe(heard)
  })
})

describe('muting the played channel', () => {
  beforeEach(() => localStorage.clear())

  it('turns Monitor up to 100%, over what was left lower', () => {
    // Arrange
    localStorage.setItem('strudel-editor-bass-monitor-volume', '0')

    // Act
    raiseBassMonitor()

    // Assert
    expect(localStorage.getItem('strudel-editor-bass-monitor-volume')).toBe('100')
    expect(readRhythmBassPlayback(true).monitorVolume).toBe(30)
  })
})
