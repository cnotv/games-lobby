import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LobbyUIOptionSlider from './LobbyUIOptionSlider.vue'

const optionsOf = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ value: `v${index}`, label: `Label ${index}` }))

const mountSlider = (count: number, picked = 'v1') =>
  mount(LobbyUIOptionSlider, {
    props: { modelValue: picked, options: optionsOf(count), label: 'Level' }
  })

describe('LobbyUIOptionSlider', () => {
  it.each([
    [2, 2, 0],
    [3, 3, 0],
    [4, 4, 0],
    [5, 0, 2],
    [12, 0, 2]
  ])('with %i options draws %i steps and %i arrows', (count, steps, arrows) => {
    const wrapper = mountSlider(count)

    expect(wrapper.findAll('.lui-option-slider__step')).toHaveLength(steps)
    expect(wrapper.findAll('button')).toHaveLength(arrows)
    expect(wrapper.findAll('.lui-option-slider__label')).toHaveLength(steps)
    expect(
      wrapper.get(steps ? '.lui-option-slider__label--picked' : '.lui-option-slider__value').text()
    ).toBe('Label 1')
    expect(wrapper.get('input').attributes('aria-valuetext')).toBe('Label 1')
  })

  it('reports the option the slider moves to', async () => {
    const wrapper = mountSlider(3)

    await wrapper.get('input').setValue('2')

    expect(wrapper.emitted('update:modelValue')).toEqual([['v2']])
  })

  it.each([
    [0, 'v0'],
    [1, 'v2']
  ])('moves one option with arrow %i', async (arrow, expected) => {
    const wrapper = mountSlider(6)

    await wrapper.findAll('button')[arrow].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
  })

  it('disables the arrow that would leave the list', () => {
    const wrapper = mountSlider(6, 'v0')

    const [previous, next] = wrapper.findAll('button')

    expect(previous.attributes('disabled')).toBeDefined()
    expect(next.attributes('disabled')).toBeUndefined()
  })

  it('shows few options as sliding text when told to', () => {
    const wrapper = mount(LobbyUIOptionSlider, {
      props: { modelValue: 'v0', options: optionsOf(2), label: 'Input', asText: true }
    })

    expect(wrapper.findAll('.lui-option-slider__step')).toHaveLength(0)
    expect(wrapper.get('.lui-option-slider__value').text()).toBe('Label 0')
  })
})
