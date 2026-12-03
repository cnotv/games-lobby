import { describe, expect, it } from 'vitest'
import { slideRangeInput, type MenuAction } from './useMenuNavigation'

const rangeAt = (value: number): HTMLInputElement => {
  const input = document.createElement('input')
  Object.assign(input, { type: 'range', min: '0', max: '2', step: '1' })
  input.value = String(value)
  return input
}

describe('slideRangeInput', () => {
  it.each<[MenuAction, number, string, number, boolean]>([
    ['right', 1, '2', 1, true],
    ['left', 1, '0', 1, true],
    ['right', 2, '2', 0, true],
    ['left', 0, '0', 0, true],
    ['down', 1, '1', 0, false],
    ['activate', 1, '1', 0, false]
  ])('on %s from %i lands on %s', (action, from, to, inputEvents, handled) => {
    const input = rangeAt(from)
    let heard = 0
    input.addEventListener('input', () => (heard += 1))

    const result = slideRangeInput(input, action)

    expect([input.value, heard, result]).toEqual([to, inputEvents, handled])
  })

  it('leaves other elements alone', () => {
    expect(slideRangeInput(document.createElement('button'), 'left')).toBe(false)
  })
})
