import { describe, expect, it, vi } from 'vitest'
import { fetchLiveQuestions, loadQuestionPool } from './liveSource'
import { ALL_BUNDLED_QUESTIONS } from './questionBank'

const encode = (text: string): string => encodeURIComponent(text)

const liveEntry = (index: number) => ({
  difficulty: 'easy',
  question: encode(`What is ${index} & more?`),
  correct_answer: encode('Right'),
  incorrect_answers: [encode('One'), encode('Two'), encode('Three')]
})

const respondWith = (body: unknown, ok = true) =>
  vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(body) })

describe('fetchLiveQuestions', () => {
  it('decodes the text and keeps the asked category', async () => {
    // Arrange
    const fetcher = respondWith({ response_code: 0, results: [liveEntry(1)] })

    // Act
    const questions = await fetchLiveQuestions(
      { category: 'science', difficulty: 'mixed', count: 1 },
      fetcher
    )

    // Assert
    expect(questions).toEqual([
      {
        id: 'live-science-0',
        category: 'science',
        difficulty: 'easy',
        question: 'What is 1 & more?',
        correct: 'Right',
        wrong: ['One', 'Two', 'Three']
      }
    ])
  })

  it('asks for one category id and the difficulty', async () => {
    const fetcher = respondWith({ response_code: 0, results: [] })
    await fetchLiveQuestions({ category: 'math', difficulty: 'hard', count: 5 }, fetcher)
    const url = new URL(fetcher.mock.calls[0][0])
    expect(url.searchParams.get('category')).toBe('19')
    expect(url.searchParams.get('difficulty')).toBe('hard')
    expect(url.searchParams.get('type')).toBe('multiple')
  })

  it('asks for every category one after the other when all is chosen', async () => {
    const fetcher = respondWith({ response_code: 0, results: [] })
    await fetchLiveQuestions({ category: 'all', difficulty: 'mixed', count: 8 }, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(4)
  })

  it.each([
    ['a refused response', respondWith({}, false)],
    ['a response code other than zero', respondWith({ response_code: 5, results: [] })],
    ['a body that is not an object', respondWith('nope')],
    ['a network error', vi.fn().mockRejectedValue(new Error('offline'))]
  ])('returns nothing for %s', async (_label, fetcher) => {
    const questions = await fetchLiveQuestions(
      { category: 'history', difficulty: 'mixed', count: 5 },
      fetcher
    )
    expect(questions).toEqual([])
  })
})

describe('loadQuestionPool', () => {
  const request = { category: 'science' as const, difficulty: 'mixed' as const, count: 2 }

  it('uses the bundled bank without calling the network', async () => {
    const fetcher = vi.fn()
    const pool = await loadQuestionPool({ ...request, source: 'bundled' }, fetcher)
    expect(fetcher).not.toHaveBeenCalled()
    expect(pool).toEqual({ questions: ALL_BUNDLED_QUESTIONS, usedFallback: false })
  })

  it('uses the live questions when enough come back', async () => {
    const fetcher = respondWith({ response_code: 0, results: [liveEntry(1), liveEntry(2)] })
    const pool = await loadQuestionPool({ ...request, source: 'live' }, fetcher)
    expect(pool.usedFallback).toBe(false)
    expect(pool.questions).toHaveLength(2)
  })

  it('falls back to the bundled bank when the live fetch comes back short', async () => {
    const fetcher = respondWith({ response_code: 0, results: [liveEntry(1)] })
    const pool = await loadQuestionPool({ ...request, source: 'live' }, fetcher)
    expect(pool).toEqual({ questions: ALL_BUNDLED_QUESTIONS, usedFallback: true })
  })
})
