import { describe, expect, it } from 'vitest'
import { lobbyReadOnlyField } from './lobbyReadOnlyField'

describe('lobbyReadOnlyField', () => {
  it('shows a select as the label of the chosen option', () => {
    const field = lobbyReadOnlyField({
      type: 'select',
      key: 'difficulty',
      label: 'Difficulty',
      value: 'medium',
      options: [
        { value: 'easy', label: 'Easy' },
        { value: 'medium', label: 'Medium' }
      ]
    })
    expect(field).toMatchObject({ type: 'select', asText: true, value: 'Medium' })
    expect(field.type === 'select' && field.options).toEqual([{ value: 'Medium', label: 'Medium' }])
  })

  it('shows a number as its digits', () => {
    expect(
      lobbyReadOnlyField({
        type: 'number',
        key: 'rounds',
        label: 'Rounds',
        value: 5,
        min: 1,
        max: 20
      })
    ).toMatchObject({ type: 'select', value: '5' })
  })

  it('shows a checkbox as On or Off', () => {
    expect(
      lobbyReadOnlyField({
        type: 'checkbox',
        key: 'winnersDraw',
        label: 'Winners draw',
        value: true
      })
    ).toMatchObject({ value: 'On' })
    expect(
      lobbyReadOnlyField({
        type: 'checkbox',
        key: 'winnersDraw',
        label: 'Winners draw',
        value: false
      })
    ).toMatchObject({ value: 'Off' })
  })
})
