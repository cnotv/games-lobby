import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LobbyUISlider from './LobbyUISlider.vue'

describe('LobbyUISlider', () => {
  it('shows its value and reports a move as a number', async () => {
    // Arrange
    const wrapper = mount(LobbyUISlider, {
      props: { modelValue: 85, min: 40, max: 400, step: 5, label: 'Delay' }
    })

    // Act
    await wrapper.get('input').setValue('120')

    // Assert
    expect(wrapper.get('input').attributes('aria-label')).toBe('Delay')
    expect((wrapper.get('input').element as HTMLInputElement).min).toBe('40')
    expect(wrapper.emitted('update:modelValue')).toEqual([[120]])
  })
})
