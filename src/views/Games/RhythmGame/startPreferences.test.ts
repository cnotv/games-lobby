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
      playInstrument: 'keys'
    })
  })

  it('remembers what the player picked, instrument included', () => {
    // Arrange
    const picked = {
      difficulty: 'very-easy',
      holdNotes: false,
      learningMode: true,
      playInstrument: 'piano' as const
    }

    // Act
    writeStartPreferences(picked)

    // Assert
    expect(readStartPreferences()).toEqual(picked)
  })

  it('keeps the valid fields of damaged storage and defaults the rest', () => {
    localStorage.setItem(
      START_PREFERENCES_STORAGE_KEY,
      JSON.stringify({ difficulty: 'impossible', holdNotes: 'yes', playInstrument: 'bass' })
    )

    expect(readStartPreferences()).toEqual({
      difficulty: 'medium',
      holdNotes: true,
      learningMode: false,
      playInstrument: 'bass'
    })
  })

  it('defaults when the stored text is not JSON', () => {
    localStorage.setItem(START_PREFERENCES_STORAGE_KEY, '{nope')

    expect(readStartPreferences().playInstrument).toBe('keys')
  })

  it.each([
    [{ useBass: true }, 'bass'],
    [{ useBass: false }, 'keys'],
    [{ useBass: true, playInstrument: 'piano' }, 'piano'],
    [{ playInstrument: 'kazoo' }, 'keys']
  ])('reads the instrument from %o as %s', (stored, expected) => {
    localStorage.setItem(START_PREFERENCES_STORAGE_KEY, JSON.stringify(stored))

    expect(readStartPreferences().playInstrument).toBe(expected)
  })
})
