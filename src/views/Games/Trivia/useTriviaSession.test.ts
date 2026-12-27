import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTriviaStore } from '@/stores/trivia'
import { useTriviaSession } from './useTriviaSession'
import { REVEAL_MS, SURVIVAL_LIVES } from './constants'
import type { TriviaConfig } from './types'

const classic: TriviaConfig = {
  mode: 'classic',
  category: 'math',
  difficulty: 'mixed',
  questionCount: 3,
  secondsPerQuestion: 10,
  hints: true
}

const setup = () => {
  const clock = { time: 1_000_000 }
  const session = useTriviaSession({ name: 'Me', color: '#abc', now: () => clock.time })
  return { clock, session, store: useTriviaStore() }
}

describe('useTriviaSession solo', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
  })
  afterEach(() => vi.useRealTimers())

  it('deals a question without the correct answer and ends in a summary', async () => {
    const { session, store } = setup()
    await session.startGame(classic)
    expect(store.phase).toBe('question')
    expect(store.question?.options).toHaveLength(4)
    expect(JSON.stringify(store.question)).not.toContain('correct')
    expect(store.totalQuestions).toBe(3)

    Array.from({ length: 3 }).forEach(() => {
      session.submitAnswer(0)
      expect(store.phase).toBe('reveal')
      vi.advanceTimersByTime(REVEAL_MS)
    })
    expect(store.phase).toBe('summary')
    expect(store.players.local.answeredCount).toBe(3)
  })

  it('waits for the answer when there is no time limit and gives no time bonus', async () => {
    const { clock, session, store } = setup()
    await session.startGame({ ...classic, secondsPerQuestion: 0 })
    expect(store.question?.endsAt).toBeNull()
    clock.time += 10 * 60 * 1000
    vi.advanceTimersByTime(10 * 60 * 1000)
    expect(store.phase).toBe('question')
    session.submitAnswer(0)
    expect(store.phase).toBe('reveal')
    const result = store.reveal?.results.local
    expect(Number.isFinite(result?.points)).toBe(true)
    expect(result?.answerMs).toBe(10 * 60 * 1000)
  })

  it('keeps every question with its right answer and what the player picked for the recap', async () => {
    const { session, store } = setup()
    await session.startGame(classic)
    Array.from({ length: 3 }).forEach(() => {
      session.submitAnswer(1)
      vi.advanceTimersByTime(REVEAL_MS)
    })
    expect(store.recap).toHaveLength(3)
    store.recap.forEach((entry) => {
      expect(entry.options).toHaveLength(4)
      expect(entry.correctIndex).toBeGreaterThanOrEqual(0)
      expect(entry.results.local.chosenIndex).toBe(1)
    })
  })

  it('scores a correct answer and resets the streak on a miss', async () => {
    const { session, store } = setup()
    await session.startGame(classic)
    session.submitAnswer(0)
    const firstWasRight = store.reveal?.results.local.correct ?? false
    expect(store.players.local.score).toBe(store.reveal?.results.local.points)
    expect(store.players.local.streak).toBe(firstWasRight ? 1 : 0)
  })

  it('scores exactly one of the four options as correct', async () => {
    const outcomes = await Promise.all(
      [0, 1, 2, 3].map(async (optionIndex) => {
        setActivePinia(createPinia())
        const { session, store } = setup()
        await session.startGame(classic)
        session.submitAnswer(optionIndex)
        return store.reveal?.results.local
      })
    )
    expect(outcomes.filter((result) => result?.correct)).toHaveLength(1)
    expect(outcomes.find((result) => result?.correct)?.points).toBeGreaterThan(0)
  })

  it('marks a missed question wrong when the timer runs out', async () => {
    const { session, store } = setup()
    await session.startGame(classic)
    vi.advanceTimersByTime(classic.secondsPerQuestion * 1000)
    expect(store.phase).toBe('reveal')
    expect(store.reveal?.results.local).toMatchObject({ correct: false, points: 0 })
  })

  it('ignores a second answer and an answer outside the options', async () => {
    const { session, store } = setup()
    await session.startGame(classic)
    session.submitAnswer(9)
    expect(store.answeredIds).toEqual([])
    session.submitAnswer(1)
    session.submitAnswer(2)
    expect(store.phase).toBe('reveal')
    expect(store.players.local.answeredCount).toBe(1)
  })

  it('removes two wrong options once with the hint', async () => {
    const { session, store } = setup()
    await session.startGame(classic)
    const removed = session.useHint()
    expect(removed).toHaveLength(2)
    expect(session.useHint()).toEqual([])
    expect(store.players.local.hintUsed).toBe(true)
  })

  it('gives no hint when the option is off', async () => {
    const { session } = setup()
    await session.startGame({ ...classic, hints: false })
    expect(session.useHint()).toEqual([])
  })

  it('survival loses a life per miss and ends at zero', async () => {
    const { session, store } = setup()
    await session.startGame({ ...classic, mode: 'survival' })
    expect(store.players.local.lives).toBe(SURVIVAL_LIVES)
    const missOne = (): void => {
      vi.advanceTimersByTime(classic.secondsPerQuestion * 1000)
      vi.advanceTimersByTime(REVEAL_MS)
    }
    Array.from({ length: SURVIVAL_LIVES }).forEach(missOne)
    expect(store.players.local.lives).toBe(0)
    expect(store.phase).toBe('summary')
  })

  it('leave clears the game', async () => {
    const { session, store } = setup()
    await session.startGame(classic)
    session.leave()
    expect(store.phase).toBe('lobby')
    expect(Object.keys(store.players)).toHaveLength(0)
  })
})
