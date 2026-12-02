import { beforeEach, describe, expect, it } from 'vitest'
import { START_PREFERENCES_STORAGE_KEY } from './config'
import { readStartPreferences, writeStartPreferences } from './startPreferences'

describe('start page preferences', () => {
  beforeEach(() => localStorage.removeItem(START_PREFERENCES_STORAGE_KEY))

  it('starts from the defaults when nothing was kept', () => {
    expect(readStartPreferences()).toEqual({
      difficulty: 'medium',
      holdNotes: true,
      learningMode: false,
      useBass: false,
      useMidiPiano: false
    })
  })

  it('remembers what the player picked, Use bass included', () => {
    // Arrange
    const picked = {
      difficulty: 'very-easy',
      holdNotes: false,
      learningMode: true,
      useBass: true,
      useMidiPiano: true
    }

    // Act
    writeStartPreferences(picked)

    // Assert
    expect(readStartPreferences()).toEqual(picked)
  })

  it('keeps the valid fields of damaged storage and defaults the rest', () => {
    localStorage.setItem(
      START_PREFERENCES_STORAGE_KEY,
      JSON.stringify({ difficulty: 'impossible', holdNotes: 'yes', useBass: true })
    )

    expect(readStartPreferences()).toEqual({
      difficulty: 'medium',
      holdNotes: true,
      learningMode: false,
      useBass: true,
      useMidiPiano: false
    })
  })

  it('defaults when the stored text is not JSON', () => {
    localStorage.setItem(START_PREFERENCES_STORAGE_KEY, '{nope')

    expect(readStartPreferences().useBass).toBe(false)
  })
})
