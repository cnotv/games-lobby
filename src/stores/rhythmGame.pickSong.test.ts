import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useRhythmGameStore } from './rhythmGame'

describe('picking a built-in song', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('drops the instrument and the song a bass channel left behind', () => {
    // Arrange
    const store = useRhythmGameStore()
    store.instrument = 'bass'
    store.customStrudelTrack = 'gm_electric_bass_finger'

    // Act
    store.pickBuiltInSong('neon-chase')

    // Assert
    expect(store.song).toBe('neon-chase')
    expect(store.instrument).toBe('piano')
    expect(store.customStrudelTrack).toBeNull()
  })
})
