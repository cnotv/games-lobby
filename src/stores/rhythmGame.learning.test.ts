import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRhythmGameStore } from './rhythmGame'

const player = (id: string) => ({
  id,
  name: id,
  color: '#fff',
  score: 0,
  combo: 0,
  maxCombo: 0,
  perfect: 0,
  good: 0,
  miss: 0
})

describe('learning mode', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('is off with company, and back when alone, keeping the choice', () => {
    const store = useRhythmGameStore()
    store.learningMode = true
    store.upsertPlayer(player('a'))
    expect(store.isLearning).toBe(true)

    store.upsertPlayer(player('b'))
    expect(store.isLearning).toBe(false)

    store.removePlayer('b')
    expect(store.isLearning).toBe(true)
  })
})
