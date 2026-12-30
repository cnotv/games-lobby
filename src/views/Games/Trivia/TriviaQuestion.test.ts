import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import TriviaQuestion from './TriviaQuestion.vue'
import type { DealtQuestion } from './types'

const buildQuestion = (index: number): DealtQuestion =>
  ({
    index,
    question: `Question ${index}`,
    options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
    endsAt: null
  }) as unknown as DealtQuestion

const mountQuestion = (overrides: Record<string, unknown> = {}) =>
  mount(TriviaQuestion, {
    attachTo: document.body,
    props: {
      question: buildQuestion(0),
      questionNumber: 1,
      totalQuestions: 10,
      timeRatio: null,
      reveal: null,
      selectedIndex: null,
      hiddenOptions: [],
      canUseHint: true,
      lives: null,
      score: 0,
      localPlayerId: 'me',
      ...overrides
    }
  })

// The controls poll on animation frames, so a press takes a few to register.
const pressArrow = async (key: string): Promise<void> => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 100))
}

describe('TriviaQuestion joypad navigation', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('focuses no answer on mount', async () => {
    const wrapper = mountQuestion()
    await nextTick()

    expect(document.activeElement).toBe(document.body)
    wrapper.unmount()
  })

  it('focuses the first answer on the first arrow press', async () => {
    const wrapper = mountQuestion()
    await nextTick()

    await pressArrow('ArrowDown')
    expect(document.activeElement?.textContent).toContain('Alpha')
    wrapper.unmount()
  })

  it('moves down through the answers and onto the hint', async () => {
    const wrapper = mountQuestion()
    await nextTick()

    await pressArrow('ArrowDown')
    await pressArrow('ArrowDown')
    expect(document.activeElement?.textContent).toContain('Beta')
    await pressArrow('ArrowDown')
    await pressArrow('ArrowDown')
    await pressArrow('ArrowDown')
    expect(document.activeElement?.textContent).toContain('50/50')
    wrapper.unmount()
  })

  it('skips an answer the hint has removed', async () => {
    const wrapper = mountQuestion({ hiddenOptions: [1] })
    await nextTick()

    await pressArrow('ArrowDown')
    await pressArrow('ArrowDown')
    expect(document.activeElement?.textContent).toContain('Gamma')
    wrapper.unmount()
  })

  it('drops focus again for the next question', async () => {
    const wrapper = mountQuestion()
    await nextTick()
    await pressArrow('ArrowDown')
    expect(document.activeElement?.textContent).toContain('Alpha')

    await wrapper.setProps({ question: buildQuestion(1) })
    await nextTick()

    expect(document.activeElement).toBe(document.body)
    await pressArrow('ArrowDown')
    expect(document.activeElement?.textContent).toContain('Alpha')
    wrapper.unmount()
  })
})

describe('TriviaQuestion wrong answer feedback', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  const revealWrong = (selectedIndex: number | null) =>
    mountQuestion({
      selectedIndex,
      reveal: {
        correctIndex: 1,
        results: {
          me: {
            playerId: 'me',
            correct: false,
            points: 0,
            answerMs: 1000,
            chosenIndex: selectedIndex
          }
        }
      }
    })

  it('says nothing after a wrong answer', () => {
    const wrapper = revealWrong(0)

    expect(wrapper.find('.trivia-question__points').exists()).toBe(false)
    wrapper.unmount()
  })

  it('still says too slow when no answer was given', () => {
    const wrapper = revealWrong(null)

    expect(wrapper.find('.trivia-question__points').text()).toBe('Too slow')
    wrapper.unmount()
  })
})
