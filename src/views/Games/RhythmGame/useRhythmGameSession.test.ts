import { describe, expect, it, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRhythmGameStore } from '@/stores/rhythmGame'
import { applyConfigPayload, applyPausePayload, applyStartPayload } from './useRhythmGameSession'

const chart = [{ lane: 1 as const, midiNote: 60, time: 500 }]

describe('the song a host shares', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each([
    ['the room config', applyConfigPayload],
    ['the start of a round', applyStartPayload]
  ])('reaches a peer at the host tempo with %s', (_moment, apply) => {
    // Arrange
    const store = useRhythmGameStore()

    const sharedSong = {
      song: 'custom' as const,
      difficulty: 'easy' as const,
      instrument: 'guitar' as const,
      startAt: 0,
      customNotes: chart,
      customTempoRate: 0.75,
      customStrudelCode: 's("bd")\nsetcps(0.375)',
      customStrudelTrack: 'gm_electric_bass_finger'
    }

    // Act
    apply(store, sharedSong)

    // Assert
    expect(store.instrument).toBe('guitar')
    expect(store.customNotes).toEqual(chart)
    expect(store.customTempoRate).toBe(0.75)
    expect(store.customStrudelCode).toBe('s("bd")\nsetcps(0.375)')
    expect(store.customStrudelTrack).toBe('gm_electric_bass_finger')
  })

  it('plays a song shared without a tempo at full speed', () => {
    const store = useRhythmGameStore()
    store.customTempoRate = 0.75
    store.customStrudelCode = 's("bd")'

    applyConfigPayload(store, { song: 'electric-pulse', difficulty: 'hard', instrument: 'bass' })

    expect(store.customTempoRate).toBe(1)
    expect(store.customStrudelCode).toBeNull()
  })
})

describe('the multiplayer mode a host shares', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('brings the mode and the parts of a band to a peer', () => {
    const store = useRhythmGameStore()
    const bandParts = [{ name: 'bass', notes: chart }]

    applyConfigPayload(store, {
      song: 'custom',
      difficulty: 'hard',
      instrument: 'bass',
      multiplayerMode: 'band',
      bandParts
    })

    expect(store.multiplayerMode).toBe('band')
    expect(store.bandParts).toEqual(bandParts)
  })

  it('starts a band round on the parts the host handed out', () => {
    const store = useRhythmGameStore()

    applyStartPayload(store, {
      song: 'custom',
      difficulty: 'hard',
      instrument: 'bass',
      startAt: 0,
      multiplayerMode: 'band',
      bandParts: [{ name: 'bass', notes: chart }],
      startedParts: { peer: 'bass' }
    })

    expect(store.startedParts).toEqual({ peer: 'bass' })
  })
})

describe('a pause pressed by another player', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('pauses and resumes the room', () => {
    const store = useRhythmGameStore()

    applyPausePayload(store, { isPaused: true })
    expect(store.isPaused).toBe(true)

    applyPausePayload(store, { isPaused: false })
    expect(store.isPaused).toBe(false)
  })

  it('does not carry over into the next round', () => {
    const store = useRhythmGameStore()
    store.phase = 'playing'
    store.isPaused = true

    store.phase = 'summary'

    expect(store.isPaused).toBe(false)
  })
})
